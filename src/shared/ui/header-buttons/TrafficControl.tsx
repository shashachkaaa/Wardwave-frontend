import {
    Alert,
    Anchor,
    Badge,
    Button,
    Card,
    Group,
    Loader,
    Modal,
    MultiSelect,
    NumberInput,
    Select,
    SimpleGrid,
    Stack,
    Tabs,
    TagsInput,
    Text,
    TextInput,
    Tooltip
} from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import { TbAdjustmentsHorizontal } from 'react-icons/tb'

import { instance } from '@shared/api/axios'

import { HeaderControl } from './HeaderControl'

const names = {
    quota: 'Квоты',
    speed: 'Скорость',
    ban: 'Баны',
    automation: 'Автоматизации',
    subscription: 'Подписки',
    status: 'Статус'
}
type Kind = keyof typeof names
interface Rule {
    id?: number
    enabled?: boolean
    moved?: number
    name: string
    kind: Kind
    nodes: string[]
    squad?: string
    fallback?: string
    username: string
    tag: string
    exempt: string[]
    hide: string[]
    message: string
    gib: number
    days: number
    expires: number | null
    start: number
    end: number
    until?: string
    by: string
    value: string
    down: number
    up: number
}
interface Item {
    name: string
    uuid: string
}
interface Dashboard {
    rules: Rule[]
    nodes: (Item & { isConnected: boolean; isDisabled: boolean; countryCode: string })[]
    squads: Item[]
    events: { id: number; createdAt: string; message: string }[]
}
const base = '/api/traffic'
const blank = (kind: Kind): Rule => ({
    kind,
    name: '',
    nodes: [],
    username: '',
    tag: '',
    exempt: [],
    hide: [],
    message: '',
    gib: 0,
    days: 0,
    expires: null,
    start: 0,
    end: 24,
    by: 'ip',
    value: '',
    down: 0,
    up: 0
})
const choices = (items: Item[]) => items.map((i) => ({ label: i.name, value: i.uuid }))
const details: Record<Kind, string> = {
    quota: 'При достижении квоты на выбранных нодах основной сквад заменяется запасным. После сброса доступ возвращается.',
    speed: 'Персональные правила имеют приоритет. При совпадении действует первое правило по ID. Лимит применяется к каждому уникальному IP на ноде. Требуется WardNode с настроенным интерфейсом. Снятие лимита занимает до 3 минут.',
    ban: 'Блокирует получение подписки. Ранее выданные конфигурации сохраняют доступ.',
    automation:
        'Переводит в запасной сквад, пока выполняются все условия. При завершении действия возвращает основной сквад.',
    subscription:
        'Меняет сообщение и скрывает хосты по тегам при обновлении подписки. Пустые фильтры охватывают всех.',
    status: 'Открывает для всех имена и состояние выбранных нод. Адреса и статистика пользователей остаются закрытыми.'
}

function Editor({
    value: r,
    update,
    data
}: {
    value: Rule
    update: (r: Rule) => void
    data: Dashboard
}) {
    const patch = (part: Partial<Rule>) => update({ ...r, ...part })
    const move = r.kind === 'quota' || r.kind === 'automation'
    const target = r.kind !== 'ban' && r.kind !== 'status'
    return (
        <Stack>
            <TextInput
                label="Название"
                maxLength={80}
                required
                value={r.name}
                onChange={(e) => patch({ name: e.target.value })}
            />
            {r.kind === 'ban' ? (
                <Group grow>
                    <Select
                        label="Тип"
                        allowDeselect={false}
                        data={[
                            { value: 'ip', label: 'IP или CIDR' },
                            { value: 'hwid', label: 'HWID' }
                        ]}
                        value={r.by}
                        onChange={(by) => patch({ by: by ?? 'ip' })}
                    />
                    <TextInput
                        label="Значение"
                        value={r.value}
                        onChange={(e) => patch({ value: e.target.value })}
                    />
                </Group>
            ) : (
                <MultiSelect
                    searchable
                    label="Ноды"
                    placeholder={
                        r.kind === 'status' || r.kind === 'speed' ? 'Выберите ноды' : 'Все ноды'
                    }
                    data={choices(data.nodes)}
                    value={r.nodes}
                    onChange={(nodes) => patch({ nodes })}
                />
            )}
            {target && (
                <>
                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                        <Select
                            label={move ? 'Основной сквад' : 'Фильтр по скваду'}
                            searchable
                            clearable
                            data={choices(data.squads)}
                            value={r.squad ?? null}
                            onChange={(s) => patch({ squad: s ?? undefined })}
                        />
                        {move && (
                            <Select
                                label="Запасной сквад"
                                searchable
                                clearable
                                data={choices(data.squads)}
                                value={r.fallback ?? null}
                                onChange={(s) => patch({ fallback: s ?? undefined })}
                            />
                        )}
                        <TextInput
                            label="Имя пользователя"
                            placeholder="Все"
                            value={r.username}
                            onChange={(e) => patch({ username: e.target.value })}
                        />
                        <TextInput
                            label="Тег пользователя"
                            value={r.tag}
                            onChange={(e) => patch({ tag: e.target.value })}
                        />
                    </SimpleGrid>
                    <TagsInput
                        label="Исключить пользователей"
                        placeholder="После каждого имени нажмите Enter"
                        value={r.exempt}
                        onChange={(exempt) => patch({ exempt })}
                    />
                    {r.kind === 'speed' && (
                        <Group grow>
                            {(['down', 'up'] as const).map((key) => (
                                <NumberInput
                                    key={key}
                                    label={key === 'down' ? 'Загрузка, Кбит/с' : 'Отдача, Кбит/с'}
                                    min={0}
                                    max={10000000}
                                    allowDecimal={false}
                                    value={r[key]}
                                    onChange={(n) => patch({ [key]: Number(n) })}
                                />
                            ))}
                        </Group>
                    )}
                    <SimpleGrid cols={{ base: 1, sm: 3 }}>
                        <NumberInput
                            label="Порог, ГиБ"
                            description="0 — без порога"
                            min={0}
                            value={r.gib}
                            onChange={(n) => patch({ gib: Number(n) })}
                        />
                        <NumberInput
                            label="Последние дни"
                            description="0 — текущий месяц UTC"
                            min={0}
                            max={366}
                            allowDecimal={false}
                            value={r.days}
                            onChange={(n) => patch({ days: Number(n) })}
                        />
                        <NumberInput
                            label="Дней до истечения ≤"
                            description="Пусто — без условия"
                            min={0}
                            allowDecimal={false}
                            value={r.expires ?? ''}
                            onChange={(n) => patch({ expires: n === '' ? null : Number(n) })}
                        />
                    </SimpleGrid>
                    {r.kind === 'subscription' && (
                        <>
                            <TextInput
                                label="Сообщение для клиента"
                                value={r.message}
                                onChange={(e) => patch({ message: e.target.value })}
                            />
                            <TagsInput
                                label="Скрыть хосты с тегами"
                                value={r.hide}
                                onChange={(hide) => patch({ hide })}
                            />
                        </>
                    )}
                </>
            )}
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
                <NumberInput
                    label="От, час UTC"
                    value={r.start}
                    min={0}
                    max={23}
                    allowDecimal={false}
                    onChange={(v) => patch({ start: Number(v) })}
                />
                <NumberInput
                    label="До, час UTC"
                    value={r.end}
                    min={0}
                    max={24}
                    allowDecimal={false}
                    onChange={(v) => patch({ end: Number(v) })}
                />
                <TextInput
                    label="Действует до, UTC"
                    type="datetime-local"
                    value={r.until?.slice(0, 16) ?? ''}
                    onChange={(e) =>
                        patch({ until: e.target.value ? e.target.value + ':00Z' : undefined })
                    }
                />
            </SimpleGrid>
        </Stack>
    )
}

export function TrafficControl() {
    const [opened, open] = useState(false)
    const [tab, setTab] = useState<Kind | 'log'>('quota')
    const [draft, edit] = useState<Rule | null>(null)
    const [notice, setNotice] = useState('')
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    const { data, isError, refetch } = useQuery({
        queryKey: ['traffic-rules'],
        enabled: opened,
        refetchInterval: opened ? 30000 : false,
        queryFn: async () => (await instance.get<{ response: Dashboard }>(base)).data.response
    })
    const execute = async (fn: () => Promise<string>) => {
        setBusy(true)
        setError('')
        setNotice('')
        try {
            setNotice(await fn())
            await refetch()
        } catch (e) {
            const message = isAxiosError(e) ? e.response?.data?.message : null
            setError(
                typeof message === 'string'
                    ? message
                    : 'Не удалось выполнить операцию. Проверьте журнал и повторите попытку.'
            )
        } finally {
            setBusy(false)
        }
    }
    const save = () =>
        execute(async () => {
            if (draft?.id) await instance.put(base + '/' + draft.id, draft)
            else await instance.post(base, draft)
            edit(null)
            return 'Сохранено в выключенном состоянии. Проверьте выборку перед включением.'
        })
    const action = (r: Rule, op: string) =>
        execute(async () => {
            const result = (await instance.post(base + '/' + r.id + '/' + op)).data.response
            if (op === 'preview')
                return (
                    'Совпадений — ' +
                    result.matched +
                    ' · переводов — ' +
                    result.moves +
                    ' · возвратов — ' +
                    result.returns +
                    ' · ' +
                    result.examples.join(', ')
                )
            return op === 'enable'
                ? 'Включено. Автоматический расчёт выполняется каждую минуту.'
                : 'Готово'
        })
    return (
        <>
            <Tooltip label="Управление трафиком">
                <HeaderControl aria-label="Управление трафиком" onClick={() => open(true)}>
                    <TbAdjustmentsHorizontal size={22} />
                </HeaderControl>
            </Tooltip>
            <Modal
                size="1000px"
                opened={opened}
                onClose={() => {
                    open(false)
                    edit(null)
                    setNotice('')
                    setError('')
                }}
                title="Wardwave · Управление трафиком"
            >
                <Stack>
                    {isError && <Alert color="red">Не удалось загрузить правила</Alert>}
                    {!data && !isError && <Loader />}
                    {data && (
                        <>
                            {!draft && (
                                <Tabs
                                    value={tab}
                                    onChange={(t) => {
                                        if (t) setTab(t as typeof tab)
                                        setNotice('')
                                        setError('')
                                    }}
                                >
                                    <Tabs.List>
                                        {Object.entries(names).map(([key, label]) => (
                                            <Tabs.Tab value={key} key={key}>
                                                {label}
                                            </Tabs.Tab>
                                        ))}
                                        <Tabs.Tab value="log">Мониторинг</Tabs.Tab>
                                    </Tabs.List>
                                </Tabs>
                            )}
                            {error && <Alert color="red">{error}</Alert>}
                            {notice && <Alert color="teal">{notice}</Alert>}
                            {tab === 'log' ? (
                                <>
                                    <SimpleGrid cols={{ base: 1, sm: 3 }}>
                                        {data.nodes.map((n) => (
                                            <Card key={n.uuid} withBorder>
                                                <Text>
                                                    {n.name} · {n.countryCode}
                                                </Text>
                                                <Badge
                                                    color={
                                                        n.isConnected && !n.isDisabled
                                                            ? 'teal'
                                                            : 'orange'
                                                    }
                                                >
                                                    {n.isDisabled
                                                        ? 'Выключена'
                                                        : n.isConnected
                                                          ? 'В сети'
                                                          : 'Недоступна'}
                                                </Badge>
                                            </Card>
                                        ))}
                                    </SimpleGrid>
                                    <Text fw={600}>Последние события</Text>
                                    {data.events.map((event) => (
                                        <Text key={event.id} size="sm">
                                            {new Date(event.createdAt).toLocaleString()} ·{' '}
                                            {event.message}
                                        </Text>
                                    ))}
                                </>
                            ) : (
                                <>
                                    <Text size="sm" c="dimmed">
                                        {details[tab]}
                                    </Text>
                                    {draft ? (
                                        <>
                                            <Editor value={draft} update={edit} data={data} />
                                            <Group justify="end">
                                                <Button
                                                    variant="default"
                                                    onClick={() => edit(null)}
                                                >
                                                    Отмена
                                                </Button>
                                                <Button loading={busy} onClick={save}>
                                                    Сохранить
                                                </Button>
                                            </Group>
                                        </>
                                    ) : (
                                        <>
                                            <Group justify="space-between">
                                                <Button
                                                    onClick={() => {
                                                        edit(blank(tab))
                                                        setNotice('')
                                                        setError('')
                                                    }}
                                                >
                                                    Создать правило
                                                </Button>
                                                {tab === 'status' && (
                                                    <Anchor
                                                        href="/api/traffic-status"
                                                        target="_blank"
                                                        rel="noopener"
                                                    >
                                                        Публичная страница ↗
                                                    </Anchor>
                                                )}
                                                <Button
                                                    variant="light"
                                                    loading={busy}
                                                    onClick={() =>
                                                        execute(async () => {
                                                            const result = await instance.post(
                                                                base + '/sync'
                                                            )
                                                            if (result.data.response.errors)
                                                                return (
                                                                    'Ошибок при выполнении: ' +
                                                                    result.data.response.errors +
                                                                    '. Проверьте мониторинг.'
                                                                )
                                                            return 'Расчёт завершён. Результаты в мониторинге.'
                                                        })
                                                    }
                                                >
                                                    Запустить активные правила
                                                </Button>
                                            </Group>
                                            {!data.rules.some((r) => r.kind === tab) && (
                                                <Text c="dimmed" py="xl" ta="center">
                                                    Правил пока нет
                                                </Text>
                                            )}
                                            {data.rules
                                                .filter((r) => r.kind === tab)
                                                .map((r) => (
                                                    <Card key={r.id} withBorder>
                                                        <Group justify="space-between">
                                                            <Text fw={600}>
                                                                #{r.id} · {r.name}
                                                            </Text>
                                                            <Badge
                                                                color={r.enabled ? 'teal' : 'gray'}
                                                            >
                                                                {r.enabled
                                                                    ? 'Включено'
                                                                    : 'Выключено'}
                                                            </Badge>
                                                        </Group>
                                                        <Text size="sm" c="dimmed">
                                                            {[
                                                                r.username,
                                                                r.tag,
                                                                r.value,
                                                                r.gib ? r.gib + ' ГиБ' : '',
                                                                r.kind === 'speed'
                                                                    ? '↓ ' +
                                                                      r.down +
                                                                      ' ↑ ' +
                                                                      r.up +
                                                                      ' Кбит/с'
                                                                    : '',
                                                                r.moved
                                                                    ? 'В запасном скваде — ' +
                                                                      r.moved
                                                                    : '',
                                                                r.until
                                                                    ? 'До ' +
                                                                      new Date(
                                                                          r.until
                                                                      ).toLocaleString()
                                                                    : '',
                                                                ...data.nodes
                                                                    .filter((n) =>
                                                                        r.nodes.includes(n.uuid)
                                                                    )
                                                                    .map((n) => n.name)
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </Text>
                                                        <Group mt="md" gap="xs">
                                                            {tab !== 'ban' && tab !== 'status' && (
                                                                <Button
                                                                    disabled={busy}
                                                                    variant="light"
                                                                    onClick={() =>
                                                                        action(r, 'preview')
                                                                    }
                                                                >
                                                                    Проверить
                                                                </Button>
                                                            )}
                                                            <Button
                                                                disabled={busy}
                                                                variant="light"
                                                                color={
                                                                    r.enabled ? 'orange' : 'teal'
                                                                }
                                                                onClick={() => {
                                                                    if (
                                                                        window.confirm(
                                                                            (r.enabled
                                                                                ? 'Отключить правило'
                                                                                : 'Включить правило') +
                                                                                ' «' +
                                                                                r.name +
                                                                                '»?'
                                                                        )
                                                                    )
                                                                        void action(
                                                                            r,
                                                                            r.enabled
                                                                                ? 'disable'
                                                                                : 'enable'
                                                                        )
                                                                }}
                                                            >
                                                                {r.enabled
                                                                    ? 'Отключить'
                                                                    : 'Включить'}
                                                            </Button>
                                                            {!r.enabled && (
                                                                <>
                                                                    <Button
                                                                        variant="default"
                                                                        onClick={() => edit(r)}
                                                                    >
                                                                        Изменить
                                                                    </Button>
                                                                    <Button
                                                                        disabled={busy}
                                                                        variant="subtle"
                                                                        color="red"
                                                                        onClick={() => {
                                                                            if (
                                                                                window.confirm(
                                                                                    'Удалить «' +
                                                                                        r.name +
                                                                                        '»?'
                                                                                )
                                                                            )
                                                                                void action(
                                                                                    r,
                                                                                    'delete'
                                                                                )
                                                                        }}
                                                                    >
                                                                        Удалить
                                                                    </Button>
                                                                </>
                                                            )}
                                                        </Group>
                                                    </Card>
                                                ))}
                                        </>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </Stack>
            </Modal>
        </>
    )
}
