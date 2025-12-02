/**
 * Color constants for the application
 * 
 * Primary Colors:
 * - backgroundColor: Dark background (#1B1B1B)
 * - accent: Bright lime accent (#C9FF27)
 * - label: White text (#FFF)
 */

export const colors = {
  // Primary Colors
  primary: {
    backgroundColor: '#1B1B1B',
    accent: '#C9FF27',
    label: '#FFF',
  },

  // Background Colors
  background: {
    primary: '#1B1B1B',
    secondary: '#2A2A2A',
    tertiary: '#3A3A3A',
    card: '#252525',
    overlay: 'rgba(0, 0, 0, 0.7)',
  },

  // Text Colors
  text: {
    primary: '#FFF',
    secondary: '#E0E0E0',
    tertiary: '#B0B0B0',
    disabled: '#666666',
    inverse: '#1B1B1B', // For text on light backgrounds
  },

  // Accent Colors & Variations
  accent: {
    primary: '#C9FF27',
    light: '#E5FF7A',
    dark: '#A5D91A',
    muted: 'rgba(201, 255, 39, 0.3)',
    pressed: '#B5E61A',
  },

  // Status Colors
  status: {
    success: '#4CAF50',
    error: '#F44336',
    warning: '#FF9800',
    info: '#2196F3',
  },

  // Border Colors
  border: {
    primary: '#3A3A3A',
    secondary: '#2A2A2A',
    accent: '#C9FF27',
    light: '#4A4A4A',
  },

  // Tab Bar Colors
  tabBar: {
    active: '#C9FF27',
    inactive: '#8E8E93',
    background: '#1B1B1B',
  },

  // Button Colors
  button: {
    primary: '#C9FF27',
    primaryText: '#1B1B1B',
    secondary: '#2A2A2A',
    secondaryText: '#FFF',
    disabled: '#3A3A3A',
    disabledText: '#666666',
  },

  // Input Colors
  input: {
    background: '#2A2A2A',
    border: '#3A3A3A',
    borderFocused: '#C9FF27',
    text: '#FFF',
    placeholder: '#8E8E93',
  },
};

// Export individual color groups for convenience
export const {
  primary,
  background,
  text,
  accent,
  status,
  border,
  tabBar,
  button,
  input,
} = colors;

// Default export
export default colors;


