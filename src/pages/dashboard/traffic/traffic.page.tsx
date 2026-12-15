import {
    ActionIcon,
    Alert,
    Badge,
    Button,
    Group,
    Loader,
    Menu,
    MultiSelect,
    NumberInput,
    Select,
    SimpleGrid,
    Stack,
    TagsInput,
    Text,
    TextInput,
    ThemeIcon,
    Tooltip
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import {
    TbCheck,
    TbClock,
    TbCode,
    TbDeviceAnalytics,
    TbExternalLink,
    TbEye,
    TbPencil,
    TbPlayerPlay,
    TbPlus,
    TbPower,
    TbRefresh,
    TbSearch,
    TbServer,
    TbTrash
} from 'react-icons/tb'

import { instance } from '@shared/api/axios'
import { trafficPages, TrafficSection } from '@shared/constants/traffic-pages'
import { TemplateInfoPopoverShared } from '@shared/ui/popovers'
import { QuotaVariables } from '@shared/ui/popovers/template-info-popover/quota-variables'
import { Page } from '@shared/ui/page'
import { CompoundDrawerShared } from '@shared/ui/compound-drawer/compound-drawer.shared'
import { DrawerFooter } from '@shared/ui/drawer-footer'
import { EntityCardShared as Entity } from '@shared/ui/entity-card'
import { PageHeaderShared } from '@shared/ui/page-header'
import { SectionCard } from '@shared/ui/section-card'

type Kind = Exclude<TrafficSection, 'log'>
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
    nodes: (Item & {
        isConnected: boolean
        isDisabled: boolean
        countryCode: string
    })[]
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
        <SectionCard.Root>
            <Stack gap="sm">
                <Text fw={600}>Основные настройки</Text>
                <TextInput
                    data-autofocus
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
            </Stack>
            {target && (
                <Stack gap="sm">
                    <Text fw={600}>Условия применения</Text>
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
                                leftSection={<TemplateInfoPopoverShared />}
                                placeholder={'Осталось {{QUOTA_LEFT_GB}} ГиБ'}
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
                </Stack>
            )}
            <Stack gap="sm">
                <Text fw={600}>Расписание</Text>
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
                            patch({
                                until: e.target.value ? e.target.value + ':00Z' : undefined
                            })
                        }
                    />
                </SimpleGrid>
            </Stack>
        </SectionCard.Root>
    )
}

function summary(r: Rule, data: Dashboard) {
    const squad = (id?: string) => data.squads.find((s) => s.uuid === id)?.name
    return [
        r.username,
        r.tag,
        r.value,
        [squad(r.squad), squad(r.fallback)].filter(Boolean).join(' → '),
        r.gib ? r.gib + ' ГиБ' : '',
        r.kind === 'speed' ? '↓ ' + r.down + ' ↑ ' + r.up + ' Кбит/с' : '',
        r.moved ? 'В запасном скваде — ' + r.moved : '',
        r.until ? 'До ' + new Date(r.until).toLocaleString() : '',
        ...data.nodes.filter((n) => r.nodes.includes(n.uuid)).map((n) => n.name)
    ]
        .filter(Boolean)
        .join(' · ')
}

function Monitoring({ data }: { data: Dashboard }) {
    const online = data.nodes.filter((n) => n.isConnected && !n.isDisabled).length
    return (
        <Stack>
            <SectionCard.Root>
                <Group justify="space-between">
                    <Group gap="xs">
                        <TbServer size={20} />
                        <Text fw={600}>Ноды</Text>
                    </Group>
                    <Badge variant="light">
                        В сети {online} из {data.nodes.length}
                    </Badge>
                </Group>
                {data.nodes.length === 0 ? (
                    <Text size="sm" c="dimmed">
                        Ноды ещё не добавлены
                    </Text>
                ) : (
                    <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="xs">
                        {data.nodes.map((n) => {
                            const active = n.isConnected && !n.isDisabled
                            return (
                                <Entity.Root key={n.uuid} isActive={active}>
                                    <Entity.Header>
                                        <Entity.Icon color={active ? 'wardwave' : 'gray'}>
                                            <TbServer size={18} />
                                        </Entity.Icon>
                                        <Entity.Content title={n.name} subtitle={n.countryCode} />
                                    </Entity.Header>
                                    <Badge
                                        variant="light"
                                        color={
                                            active ? 'wardwave' : n.isDisabled ? 'gray' : 'orange'
                                        }
                                        style={{ flexShrink: 0 }}
                                    >
                                        {n.isDisabled
                                            ? 'Выключена'
                                            : active
                                              ? 'В сети'
                                              : 'Недоступна'}
                                    </Badge>
                                </Entity.Root>
                            )
                        })}
                    </SimpleGrid>
                )}
            </SectionCard.Root>
            <SectionCard.Root gap="sm">
                <Group gap="xs">
                    <TbDeviceAnalytics size={20} />
                    <Text fw={600}>Последние события</Text>
                </Group>
                {data.events.length === 0 && (
                    <Text size="sm" c="dimmed">
                        Событий пока нет
                    </Text>
                )}
                {data.events.map((event) => (
                    <Group key={event.id} gap="xs" align="flex-start" wrap="nowrap">
                        <ThemeIcon variant="soft" size="md">
                            <TbClock size={16} />
                        </ThemeIcon>
                        <Stack gap={2} style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                            <Text size="sm">{event.message}</Text>
                            <Text size="xs" c="dimmed">
                                {new Date(event.createdAt).toLocaleString()}
                            </Text>
                        </Stack>
                    </Group>
                ))}
            </SectionCard.Root>
        </Stack>
    )
}

export function TrafficPage({ tab }: { tab: TrafficSection }) {
    const title = trafficPages[tab].name
    const [draft, edit] = useState<Rule | null>(null)
    const [notice, setNotice] = useState('')
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    const [search, setSearch] = useState('')
    const { data, isError, isFetching, refetch } = useQuery({
        queryKey: ['traffic-rules'],
        refetchInterval: 30000,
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
            setSearch('')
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
    const Icon = trafficPages[tab].icon
    const rules = data?.rules.filter((r) => r.kind === tab) ?? []
    const startEdit = (rule: Rule) => {
        setNotice('')
        setError('')
        edit(rule)
    }
    const sync = () =>
        execute(async () => {
            const result = await instance.post(base + '/sync')
            if (result.data.response.errors)
                return (
                    'Ошибок при выполнении: ' +
                    result.data.response.errors +
                    '. Проверьте мониторинг.'
                )
            return 'Расчёт завершён. Результаты в мониторинге.'
        })
    const confirm = (r: Rule, op: 'delete' | 'enable' | 'disable') => {
        const verb = { delete: 'Удалить', enable: 'Включить', disable: 'Отключить' }[op]
        modals.openConfirmModal({
            title: verb + ' правило?',
            children: (
                <Text size="sm" style={{ overflowWrap: 'anywhere' }}>
                    {r.name} · #{r.id}
                </Text>
            ),
            labels: { cancel: 'Отмена', confirm: verb },
            confirmProps: { color: op === 'delete' ? 'red' : 'wardwave' },
            onConfirm: () => void action(r, op)
        })
    }
    const query = search.trim().toLowerCase()
    const visible =
        data && query
            ? rules.filter((r) =>
                  [r.name, r.id, summary(r, data)].join(' ').toLowerCase().includes(query)
              )
            : rules
    return (
        <Page title={title}>
            <PageHeaderShared
                title={title}
                icon={<Icon size={24} />}
                wrapActions
                actions={
                    <>
                        {tab === 'status' && (
                            <Tooltip label="Публичная страница" withArrow>
                                <ActionIcon
                                    aria-label="Публичная страница"
                                    component="a"
                                    href="/api/traffic-status"
                                    target="_blank"
                                    rel="noopener"
                                    size="input-md"
                                    variant="soft"
                                >
                                    <TbExternalLink size={23} />
                                </ActionIcon>
                            </Tooltip>
                        )}
                        <Tooltip label="Обновить" withArrow>
                            <ActionIcon
                                aria-label="Обновить"
                                variant="soft"
                                size="input-md"
                                onClick={() => void refetch()}
                                loading={isFetching}
                            >
                                <TbRefresh size={24} />
                            </ActionIcon>
                        </Tooltip>
                        {data && tab !== 'log' && (
                            <>
                                <Tooltip label="Запустить все активные правила" withArrow>
                                    <ActionIcon
                                        aria-label="Запустить все активные правила"
                                        size="input-md"
                                        variant="soft"
                                        disabled={busy}
                                        onClick={() =>
                                            modals.openConfirmModal({
                                                title: 'Запустить активные правила?',
                                                children: (
                                                    <Text size="sm">
                                                        Панель выполнит правила из всех разделов,
                                                        включая те, которые могут изменить сквады
                                                        пользователей.
                                                    </Text>
                                                ),
                                                labels: { cancel: 'Отмена', confirm: 'Запустить' },
                                                onConfirm: () => void sync()
                                            })
                                        }
                                    >
                                        <TbPlayerPlay size={22} />
                                    </ActionIcon>
                                </Tooltip>
                                <Tooltip label="Создать правило" withArrow>
                                    <ActionIcon
                                        aria-label="Создать правило"
                                        variant="soft"
                                        size="input-md"
                                        disabled={busy}
                                        onClick={() => startEdit(blank(tab))}
                                    >
                                        <TbPlus size={24} />
                                    </ActionIcon>
                                </Tooltip>
                            </>
                        )}
                    </>
                }
            />
            <Stack>
                {isError && (
                    <Alert color="red">
                        Не удалось загрузить данные. Попробуйте обновить страницу.
                    </Alert>
                )}
                {!data && !isError && <Loader mx="auto" />}
                {error && !draft && (
                    <Alert color="red" withCloseButton onClose={() => setError('')}>
                        {error}
                    </Alert>
                )}
                {notice && (
                    <Alert color="wardwave" withCloseButton onClose={() => setNotice('')}>
                        {notice}
                    </Alert>
                )}
                {data &&
                    (tab === 'log' ? (
                        <Monitoring data={data} />
                    ) : rules.length === 0 ? (
                        <SectionCard.Root p="xl">
                            <Stack align="center" gap="sm" py="xl">
                                <ThemeIcon size={64} radius="xl" variant="soft">
                                    <Icon size={32} />
                                </ThemeIcon>
                                <Text fw={600} size="lg">
                                    Правил пока нет
                                </Text>
                                <Text ta="center" size="sm" c="dimmed" maw={520}>
                                    {details[tab]}
                                </Text>
                                <Button
                                    variant="light"
                                    mt="xs"
                                    leftSection={<TbPlus size={18} />}
                                    disabled={busy}
                                    onClick={() => startEdit(blank(tab))}
                                >
                                    Создать правило
                                </Button>
                            </Stack>
                        </SectionCard.Root>
                    ) : (
                        <SectionCard.Root>
                            <Group justify="space-between">
                                <Group gap="xs">
                                    <Text fw={600}>Правила</Text>
                                    <Badge variant="light">{rules.length}</Badge>
                                </Group>
                                <TextInput
                                    aria-label="Поиск правил"
                                    placeholder="Поиск правил"
                                    leftSection={<TbSearch size={16} />}
                                    value={search}
                                    onChange={(e) => setSearch(e.currentTarget.value)}
                                    w={{ base: '100%', xs: 250 }}
                                />
                            </Group>
                            <Stack gap="xs" data-drag-handle="hidden">
                                {visible.length === 0 && (
                                    <Text ta="center" size="sm" c="dimmed" py="md">
                                        Ничего не найдено
                                    </Text>
                                )}
                                {visible.map((r) => {
                                    const info = summary(r, data)
                                    return (
                                        <Entity.Root key={r.id} isActive={!!r.enabled}>
                                            <Entity.Header>
                                                <Entity.Icon
                                                    color={r.enabled ? 'wardwave' : 'gray'}
                                                >
                                                    <Icon size={20} />
                                                </Entity.Icon>
                                                <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                                                    <Group gap="xs">
                                                        <Text
                                                            fw={600}
                                                            ff="monospace"
                                                            style={{ overflowWrap: 'anywhere' }}
                                                        >
                                                            {r.name}
                                                        </Text>
                                                        <Badge
                                                            size="xs"
                                                            variant="light"
                                                            color={r.enabled ? 'wardwave' : 'gray'}
                                                        >
                                                            {r.enabled ? 'Включено' : 'Выключено'}
                                                        </Badge>
                                                    </Group>
                                                    <Text
                                                        c="dimmed"
                                                        size="xs"
                                                        style={{ overflowWrap: 'anywhere' }}
                                                    >
                                                        #{r.id}
                                                        {info && ' · ' + info}
                                                    </Text>
                                                </Stack>
                                            </Entity.Header>
                                            <Entity.Actions>
                                                <Entity.Menu
                                                    label={'Действия с правилом «' + r.name + '»'}
                                                >
                                                    {tab === 'quota' && (
                                                        <Menu.Item
                                                            leftSection={<TbCode size={16} />}
                                                            onClick={() =>
                                                                modals.open({
                                                                    zIndex: 400,
                                                                    title: r.name,
                                                                    children: (
                                                                        <QuotaVariables id={r.id} />
                                                                    )
                                                                })
                                                            }
                                                        >
                                                            Переменные квоты
                                                        </Menu.Item>
                                                    )}
                                                    {!r.enabled && (
                                                        <Menu.Item
                                                            disabled={busy}
                                                            leftSection={<TbPencil size={16} />}
                                                            onClick={() => startEdit(r)}
                                                        >
                                                            Изменить
                                                        </Menu.Item>
                                                    )}
                                                    {tab !== 'ban' && tab !== 'status' && (
                                                        <Menu.Item
                                                            disabled={busy}
                                                            leftSection={<TbEye size={16} />}
                                                            onClick={() =>
                                                                void action(r, 'preview')
                                                            }
                                                        >
                                                            Проверить
                                                        </Menu.Item>
                                                    )}
                                                    <Menu.Item
                                                        disabled={busy}
                                                        leftSection={<TbPower size={16} />}
                                                        onClick={() =>
                                                            confirm(
                                                                r,
                                                                r.enabled ? 'disable' : 'enable'
                                                            )
                                                        }
                                                    >
                                                        {r.enabled ? 'Отключить' : 'Включить'}
                                                    </Menu.Item>
                                                    {!r.enabled && (
                                                        <>
                                                            <Menu.Divider />
                                                            <Menu.Item
                                                                color="red"
                                                                disabled={busy}
                                                                leftSection={<TbTrash size={16} />}
                                                                onClick={() => confirm(r, 'delete')}
                                                            >
                                                                Удалить
                                                            </Menu.Item>
                                                        </>
                                                    )}
                                                </Entity.Menu>
                                            </Entity.Actions>
                                        </Entity.Root>
                                    )
                                })}
                            </Stack>
                        </SectionCard.Root>
                    ))}
            </Stack>
            {data && draft && (
                <CompoundDrawerShared
                    title={draft.id ? 'Изменить правило' : 'Создать правило'}
                    drawerProps={{
                        opened: true,
                        position: 'right',
                        size: 'lg',
                        onClose: () => {
                            if (!busy) {
                                edit(null)
                                setError('')
                            }
                        }
                    }}
                >
                    <form
                        onSubmit={(e) => {
                            e.preventDefault()
                            if (!busy) void save()
                        }}
                    >
                        <Text c="dimmed" size="sm" p="sm">
                            {details[draft.kind]}
                        </Text>
                        <Editor data={data} value={draft} update={edit} />
                        <DrawerFooter>
                            {error && (
                                <Alert color="red" w="100%">
                                    {error}
                                </Alert>
                            )}
                            <Button
                                variant="default"
                                disabled={busy}
                                onClick={() => {
                                    edit(null)
                                    setError('')
                                }}
                            >
                                Отмена
                            </Button>
                            <Button
                                type="submit"
                                loading={busy}
                                leftSection={<TbCheck size={17} />}
                            >
                                Сохранить
                            </Button>
                        </DrawerFooter>
                    </form>
                </CompoundDrawerShared>
            )}
        </Page>
    )
}
