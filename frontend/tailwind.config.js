/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1.25rem",
        sm: "1.5rem",
        lg: "2rem",
      },
      screens: {
        "2xl": "1320px",
      },
    },
    extend: {
      colors: {
        shell: "#0B1220",
        offwhite: "#F5F6F8",
        midnight: "#10151E",
        ink: "#0B0F16",
        navy: {
          DEFAULT: "#1C2A3C",
          950: "#0D131C",
          900: "#111925",
          800: "#16202D",
          700: "#1C2A3C",
          600: "#24364D",
          500: "#2E4560",
        },
        steel: {
          DEFAULT: "#6685AB",
          200: "#C3D2E2",
          300: "#9DB4CE",
          400: "#83A0C0",
          500: "#6685AB",
          600: "#4F6B8E",
          700: "#3D5470",
        },
        silver: {
          DEFAULT: "#D5DCE5",
          200: "#EDF1F5",
          300: "#E2E8EF",
          400: "#D5DCE5",
          500: "#B9C3D1",
          600: "#93A1B3",
        },
        light: "#F5F6F8",
        success: "#2F8F6B",
        warning: "#B7791F",
        danger: "#B4473E",
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: [
          "Manrope",
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 21, 30, 0.04), 0 12px 32px -18px rgba(16, 21, 30, 0.25)",
        lift: "0 2px 4px rgba(16, 21, 30, 0.05), 0 24px 48px -24px rgba(16, 21, 30, 0.35)",
        panel: "0 28px 60px -34px rgba(5, 8, 14, 0.7)",
        hero: "0 30px 70px -40px rgba(5, 8, 14, 0.85)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.06)",
      },
      borderRadius: {
        xs: "3px",
        sm: "5px",
        md: "8px",
        lg: "12px",
        xl: "18px",
        card: "16px",
        panel: "18px",
        hero: "20px",
      },
      spacing: {
        nav: "5rem",
        "section-sm": "3.5rem",
        section: "5rem",
      },
      letterSpacing: {
        tightest: "-0.045em",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.4s ease both",
        "pulse-soft": "pulse-soft 1.4s ease-in-out infinite",
      },
      backgroundImage: {
        "hero-fade":
          "linear-gradient(90deg, rgba(9,13,20,0.92) 0%, rgba(9,13,20,0.65) 42%, rgba(9,13,20,0.15) 75%, rgba(9,13,20,0.35) 100%)",
      },
    },
  },
  plugins: [],
};
