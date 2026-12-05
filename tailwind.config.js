/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sage: {
          DEFAULT: 'var(--sage)',
          muted: 'var(--sage-muted)',
          hover: 'var(--sage-hover)',
          light: 'var(--sage-light)',
        },
        tomato: {
          DEFAULT: 'var(--tomato)',
          muted: 'var(--tomato-muted)',
          hover: 'var(--tomato-hover)',
          light: 'var(--tomato-light)',
        },
        offwhite: {
          DEFAULT: 'var(--offwhite)',
          card: 'var(--offwhite-card)',
          tint: 'var(--offwhite-tint)',
        },
        bg: 'var(--background)',
        surface: 'var(--surface)',
        'surface-raised': 'var(--surface-raised)',
        border: 'var(--border)',
        'border-subtle': 'var(--border-subtle)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-tertiary': 'var(--text-tertiary)',
        accent: 'var(--accent)',
        'accent-muted': 'var(--accent-muted)',
        'accent-hover': 'var(--accent-hover)',
        success: 'var(--success)',
        'success-muted': 'var(--success-muted)',
        warn: 'var(--warn)',
        'warn-muted': 'var(--warn-muted)',
        danger: 'var(--danger)',
        'danger-muted': 'var(--danger-muted)',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
