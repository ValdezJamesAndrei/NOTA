const tintColorLight = '#FF9B9B';
const tintColorDark = '#FF9B9B';

export default {
  light: {
    text: '#000',
    background: '#FFF0F0',
    tint: tintColorLight,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorLight,
    inputBackground: '#F0E1E1',
    buttonBackground: '#FF9B9B',
    cardBackground: '#FFF0F0',
    shadowDark: '#E6D6D6',
    shadowLight: '#FFFFFF',
    border: '#EADCDC'
  },
  dark: {
    text: '#000', // keeping light theme forced for now to match design
    background: '#FFF0F0',
    tint: tintColorDark,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorDark,
    inputBackground: '#F0E1E1',
    buttonBackground: '#FF9B9B',
    cardBackground: '#FFF0F0',
    shadowDark: '#E6D6D6',
    shadowLight: '#FFFFFF',
    border: '#EADCDC'
  },
};
