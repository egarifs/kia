import daisyui from 'daisyui';

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 16px 40px rgba(132, 43, 84, 0.12)',
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        kia: {
          primary: '#d60056',
          secondary: '#2398b8',
          accent: '#0d9365',
          neutral: '#343236',
          'base-100': '#ffffff',
          'base-200': '#f8f8fb',
          'base-300': '#f1d7e4',
          info: '#2398b8',
          success: '#0d9365',
          warning: '#f6b443',
          error: '#d83a52',
        },
      },
    ],
  },
};
