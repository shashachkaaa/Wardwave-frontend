import { TbChartPie, TbBan, TbBolt, TbGauge, TbWorld, TbFilter, TbActivity } from 'react-icons/tb'

export const trafficPages = {
    quota: {
        name: 'Квоты трафика',
        icon: TbChartPie,
        id: 'traffic-quota',
        href: '/dashboard/traffic/quota'
    },
    ban: {
        name: 'Баны',
        icon: TbBan,
        id: 'traffic-ban',
        href: '/dashboard/traffic/ban'
    },
    automation: {
        name: 'Автоматизации',
        icon: TbBolt,
        id: 'traffic-automation',
        href: '/dashboard/traffic/automation'
    },
    speed: {
        name: 'Лимиты скорости',
        icon: TbGauge,
        id: 'traffic-speed',
        href: '/dashboard/traffic/speed'
    },
    status: {
        name: 'Публичный статус',
        icon: TbWorld,
        id: 'traffic-status',
        href: '/dashboard/traffic/status'
    },
    subscription: {
        name: 'Правила подписок',
        icon: TbFilter,
        id: 'traffic-subscription',
        href: '/dashboard/traffic/subscription'
    },
    log: {
        name: 'Мониторинг трафика',
        icon: TbActivity,
        id: 'traffic-log',
        href: '/dashboard/traffic/log'
    }
} as const

export type TrafficSection = keyof typeof trafficPages
