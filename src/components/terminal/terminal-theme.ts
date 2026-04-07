export const TERMINAL_FONT_FAMILY = '"Cascadia Code", "Cascadia Mono", "JetBrains Mono", monospace'

export function buildTerminalTheme(mode: 'light' | 'dark') {
  if (mode === 'dark') {
    return {
      background: '#282c34',
      foreground: '#dcdfe4',
      cursor: '#61afef',
      cursorAccent: '#282c34',
      selectionBackground: 'rgba(97, 175, 239, 0.24)',
      black: '#282c34',
      red: '#e06c75',
      green: '#98c379',
      yellow: '#e5c07b',
      blue: '#61afef',
      magenta: '#c678dd',
      cyan: '#56b6c2',
      white: '#dcdfe4',
      brightBlack: '#4f5666',
      brightRed: '#e06c75',
      brightGreen: '#98c379',
      brightYellow: '#e5c07b',
      brightBlue: '#61afef',
      brightMagenta: '#c678dd',
      brightCyan: '#56b6c2',
      brightWhite: '#ffffff',
    }
  }

  return {
    background: '#fafafa',
    foreground: '#383a42',
    cursor: '#526fff',
    cursorAccent: '#fafafa',
    selectionBackground: 'rgba(82, 111, 255, 0.18)',
    black: '#383a42',
    red: '#e45649',
    green: '#50a14f',
    yellow: '#c18401',
    blue: '#0184bc',
    magenta: '#a626a4',
    cyan: '#0997b3',
    white: '#fafafa',
    brightBlack: '#4f525d',
    brightRed: '#df6c75',
    brightGreen: '#98c379',
    brightYellow: '#e4c07a',
    brightBlue: '#61afef',
    brightMagenta: '#c577dd',
    brightCyan: '#56b5c1',
    brightWhite: '#ffffff',
  }
}
