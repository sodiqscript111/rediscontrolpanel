/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: '#0a0a0a',
                surface: '#111111',
                tertiary: '#1a1a1a', // Added tertiary
                primary: '#22c55e',
                secondary: '#999999',
                border: '#2a2a2a',
                text: '#e8e8e8',
                muted: '#666666',
            }
        },
    },
    plugins: [],
}
