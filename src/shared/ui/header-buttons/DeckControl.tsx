import { Anchor, Button, Group, Modal, SimpleGrid, Stack, Text, Tooltip } from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { TbAdjustmentsHorizontal } from 'react-icons/tb'

import { instance } from '@shared/api/axios'

import { HeaderControl } from './HeaderControl'

interface Overview {
    origin: string
    counts: Record<string, number> | null
    ready: boolean
    shaping: boolean
}

const pages = [
    ['quotas', 'Квоты'],
    ['speed', 'Скорость'],
    ['bans', 'Баны'],
    ['automations', 'Автоматизации'],
    ['subproxy', 'Подписки'],
    ['servers', 'Серверы'],
    ['statuspage', 'Статус'],
    ['events', 'События'],
    ['jobs', 'Задачи'],
    ['overview', 'Все функции']
] as const

export function DeckControl() {
    const [opened, setOpened] = useState(false)
    const [page, setPage] = useState('')
    const { data, isError } = useQuery({
        queryKey: ['warddeck', 'summary'],
        queryFn: async () => {
            const result = await instance.get<{ response: Overview | null }>('/api/system/warddeck')
            return result.data.response ?? null
        },
        refetchInterval: opened ? 30000 : false,
        retry: false
    })
    if (!data || !/^https:\/\/[a-z0-9.-]+$/.test(data.origin)) return null
    const url = data.origin + '/#' + page
    const counts = isError ? null : data.counts
    return (
        <>
            <Tooltip label="RemnaDeck · Управление трафиком">
                <HeaderControl aria-label="RemnaDeck" onClick={() => setOpened(true)}>
                    <TbAdjustmentsHorizontal size={22} />
                </HeaderControl>
            </Tooltip>
            <Modal
                fullScreen
                opened={opened}
                onClose={() => {
                    setOpened(false)
                    setPage('')
                }}
                title="Wardwave / RemnaDeck"
            >
                <Stack gap="sm">
                    <Group>
                        {page && (
                            <Button variant="light" onClick={() => setPage('')}>
                                К разделам
                            </Button>
                        )}
                        <Anchor href={url} target="_blank" rel="noopener noreferrer">
                            Открыть отдельно ↗
                        </Anchor>
                    </Group>
                    {page ? (
                        <iframe
                            title="RemnaDeck"
                            src={url}
                            referrerPolicy="no-referrer"
                            style={{ width: '100%', height: 'calc(100dvh - 150px)', border: 0 }}
                        />
                    ) : (
                        <>
                            {!counts ? (
                                <Text c="orange">
                                    Сводка недоступна. Проверьте сервис и ключ подключения.
                                </Text>
                            ) : !data.ready ? (
                                <Text>Откройте «Все функции» и завершите подключение панели.</Text>
                            ) : (
                                <Text>
                                    Под запасным сквадом по квоте — {counts.moved}. Персональных
                                    лимитов — {counts.limits}. Шейпинг{' '}
                                    {data.shaping ? 'включён' : 'выключен'}.
                                </Text>
                            )}
                            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
                                {pages.map(([id, label]) => (
                                    <Button
                                        key={id}
                                        size="lg"
                                        variant="light"
                                        onClick={() => setPage(id)}
                                    >
                                        {label}
                                        {counts?.[id] != null && ' · ' + counts[id]}
                                    </Button>
                                ))}
                            </SimpleGrid>
                            <Text c="dimmed" size="sm">
                                Счётчики показывают активные правила и записи банов. Для управления
                                нужна отдельная сессия RemnaDeck.
                            </Text>
                        </>
                    )}
                </Stack>
            </Modal>
        </>
    )
}
