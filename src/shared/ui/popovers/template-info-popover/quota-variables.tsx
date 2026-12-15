import { Stack, Text } from '@mantine/core'

import { CopyableCodeBlock } from '@shared/ui/copyable-code-block'

export function QuotaVariables({ id }: { id?: number }) {
    const suffix = id === undefined ? '' : ':id=' + id
    return (
        <Stack gap="xs">
            <Text fw={600}>Квота трафика · ГиБ</Text>
            <Text size="sm" c="dimmed">
                {id === undefined
                    ? 'Используется квота с наименьшим остатком. Для конкретного правила скопируйте переменную из его меню в разделе «Квоты трафика».'
                    : 'Переменные правила #' +
                      id +
                      ' для подписки, названия или описания хоста.'}{' '}
                Если квота не действует для пользователя, вместо числа появится «-».
            </Text>
            {[
                ['LEFT', 'Осталось'],
                ['USED', 'Использовано'],
                ['TOTAL', 'Лимит']
            ].map(([key, label]) => (
                <CopyableCodeBlock
                    key={key}
                    inputWrapperProps={{ label }}
                    color="wardwave.4"
                    size="small"
                    value={'{{QUOTA_' + key + '_GB' + suffix + '}}'}
                />
            ))}
        </Stack>
    )
}
