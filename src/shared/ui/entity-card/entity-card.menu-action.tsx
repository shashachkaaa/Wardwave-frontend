import { ActionIcon, Menu } from '@mantine/core'
import { useDisclosure, useId } from '@mantine/hooks'
import { TbDots } from 'react-icons/tb'

import classes from './entity-card.module.css'

interface MenuActionProps {
    label?: string
    children: React.ReactNode
}

export function EntityCardMenuAction({ children, label }: MenuActionProps) {
    const uuid = useId()
    const [opened, handlers] = useDisclosure()

    return (
        <Menu
            key={uuid}
            onClose={handlers.close}
            onOpen={handlers.open}
            position="bottom-end"
            radius="md"
            trigger="click-hover"
            openDelay={150}
            withinPortal
        >
            <Menu.Target>
                <ActionIcon
                    aria-label={label}
                    className={classes.menuControl}
                    color={opened ? 'wardwave' : 'gray'}
                    onClick={(event) => event.stopPropagation()}
                    size="30"
                    variant={opened ? 'light' : 'subtle'}
                >
                    <TbDots size={18} />
                </ActionIcon>
            </Menu.Target>

            <Menu.Dropdown onClick={(event) => event.stopPropagation()}>{children}</Menu.Dropdown>
        </Menu>
    )
}
