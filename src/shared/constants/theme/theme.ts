import { createTheme } from '@mantine/core'

import { variantColorResolver } from './colors-resolver'
import components from './overrides'

export const theme = createTheme({
    variantColorResolver,
    components,
    cursorType: 'pointer',
    fontFamily:
        'Montserrat, Vazirmatn, Apple Color Emoji, Noto Sans SC, Twemoji Country Flags, sans-serif',
    fontFamilyMonospace: 'Fira Mono, monospace',
    breakpoints: {
        xs: '30em',
        sm: '40em',
        md: '48em',
        lg: '64em',
        xl: '80em',
        '2xl': '96em',
        '3xl': '120em',
        '4xl': '160em'
    },

    scale: 1,
    fontSmoothing: true,
    focusRing: 'never',
    white: '#ffffff',
    black: '#24292f',
    colors: {
        wardwave: [
            '#F5F3FF',
            '#EDE9FE',
            '#DDD6FE',
            '#C4B5FD',
            '#B49AFC',
            '#A78BFA',
            '#8B5CF6',
            '#7C3AED',
            '#6D28D9',
            '#5B21B6'
        ],
        dark: [
            '#E0DFE7',
            '#C1C0CC',
            '#9E9DAF',
            '#787789',
            '#504F60',
            '#373641',
            '#272730',
            '#18181F',
            '#111116',
            '#0B0B0F'
        ],
        'shaded-gray': [
            '#f5f5f5',
            '#e8e8e8',
            '#d4d4d4',
            '#c0c0c0',
            '#a8a8a8',
            '#a0a0a0',
            '#808080',
            '#686868',
            '#505050',
            '#383838'
        ]
    },
    primaryShade: 7,
    primaryColor: 'wardwave',
    autoContrast: true,
    luminanceThreshold: 0.3,
    headings: {
        fontWeight: '600'
    },
    defaultRadius: 'md'
})
