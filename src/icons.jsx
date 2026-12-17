import React from 'react';

const paths = {
  folder:'M3 6Q3 4 5 4H10L12 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18ZM3 10H21',
  assets:'M7 3H19Q21 3 21 5V15H7ZM4 7V19H17M8 13L12 9L15 12L17 10L20 13M17 6H17.2',
  frame: 'M8 3H4Q3 3 3 4V9M15 3H20Q21 3 21 4V9M3 15V20Q3 21 4 21H9M21 15V20Q21 21 20 21H15M7 8H17M7 12H13',
  grip:'M8 20L20 8M14 20L20 14',
  document:'M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H14',
  list:'M4 5H5M4 12H5M4 19H5M9 5H20M9 12H20M9 19H20',
  table:'M3 4H21V20H3ZM3 9H21M3 14H21M10 9V20',
  pickJson:'M8 3Q5 3 5 6V9Q5 12 2 12Q5 12 5 15V18Q5 21 8 21M16 3Q19 3 19 6V9Q19 12 22 12Q19 12 19 15V18Q19 21 16 21M10 15L14 9',
  replaceText:'M4 7H20L16 3M20 17H4L8 21M4 12H8M16 12H20',
  number:'M10 4L7 20M17 4L14 20M5 9H20M4 15H19',
  boolean:'M8 7H16A5 5 0 0 1 16 17H8A5 5 0 0 1 8 7ZM16 10A2 2 0 1 0 16 14A2 2 0 1 0 16 10',
  enum:'M4 5H20V19H4ZM8 10L12 14L16 10',
  convert:'M10 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM10 8C14 8 10 16 14 16M16 12H20Q22 12 22 14V18Q22 20 20 20H16Q14 20 14 18V14Q14 12 16 12Z',
  numberCompare:'M4 5L11 12L4 19M14 9H21M14 15H21',
  logic:'M6 5H12A7 7 0 0 1 12 19H6ZM2 9H6M2 15H6M19 12H22',
  math:'M4 7H10M7 4V10M14 7H20M5 14L10 19M5 19L10 14M14 15H20M14 19H20',
  variable:'M7 4H5Q3 4 3 7V17Q3 20 5 20H7M17 4H19Q21 4 21 7V17Q21 20 19 20H17M8 9L11 16H12L16 9',
  readVariable:'M10 5H5Q3 5 3 7V17Q3 19 5 19H10M8 12H21M16 7L21 12L16 17',
  subflow:'M3 6H7V10H3ZM17 14H21V18H17ZM7 8H10Q12 8 12 10V14Q12 16 14 16H17M3 16H8M16 8H21',
  library:'M4 4H20Q21 4 21 5V19Q21 20 20 20H4Q3 20 3 19V5Q3 4 4 4ZM14 4V20M17 8H18M17 12H18',
  start:'M5 21V4C11 1 13 7 20 4V14C13 17 11 11 5 14',
  return:'M20 5V12Q20 15 17 15H4M9 10L4 15L9 20',
  execBranch:'M3 12H7C12 12 10 5 15 5H21M17 1L21 5L17 9M7 12C12 12 10 19 15 19H21M17 15L21 19L17 23',
  sequence:'M2 12H8M8 5V19M8 5H21L18 2M21 5L18 8M8 12H21L18 9M21 12L18 15M8 19H21L18 16M21 19L18 22',
  forLoop:'M4 10V9A5 5 0 0 1 9 4H19L16 1M19 4L16 7M20 14V15A5 5 0 0 1 15 20H5L8 17M5 20L8 23M9 12H15',
  branch:'M4 5H7Q11 5 11 9V15Q11 19 7 19H4M11 12H21L17 8M21 12L17 16',
  writeText:'M3 19L6 13L16 3L21 8L11 18L4 20ZM13 6L18 11M15 20H21M4 3V9M1 6H7',
  resize:'M4 10V4H10M14 20H20V14M20 10V4H14M10 20H4V14M4 4L10 10M20 20L14 14',
  collage:'M3 4H21V20H3ZM11 4V20M11 12H21',
  compare:'M12 2V22M8 5H3V19H8M16 5H21V19H16M8 10L6 12L8 14M16 10L18 12L16 14',
  still:'M3 4H21V20H3ZM3 9H21M5 4L8 9M11 4L14 9M17 4L20 9M10 12L15 14.5L10 17Z',
  palette:'M12 3A9 9 0 1 0 12 21C16 21 10 15 15 15H17C24 15 21 3 12 3ZM7 11V12M10 7V8M15 7V8M18 10V11',
  trimAudio:'M4 4H7V20H4M20 4H17V20H20M10 9V15M14 6V18',
  chat: 'M3 6Q3 3 6 3H18Q21 3 21 6V15Q21 18 18 18H10L5 21V18Q3 18 3 15ZM7 9H17M7 13H13',
  canvas: 'M1.7 17V7M1.7 10.3C1.7 6 7.5 6 7.5 10.3V17M7.5 10.3C7.5 6 12 5.9 13.6 10L15.4 14.4C17.3 19.2 22.3 17.3 22.3 12C22.3 6.7 17.3 4.8 15.4 9.6L13.6 14Q12.4 17 11.45 17',
  text: 'M4 7V4H20V7M12 4V20M8 20H16',
  join: 'M3 5H7C13 5 9 12 15 12H21M3 19H7C13 19 9 12 15 12M17 8L21 12L17 16',
  format: 'M9 3Q6 3 6 6V9Q6 12 3 12Q6 12 6 15V18Q6 21 9 21M15 3Q18 3 18 6V9Q18 12 21 12Q18 12 18 15V18Q18 21 15 21M10 12H14',
  image: 'M5 3.8H19Q21 3.8 21 6V18Q21 20.2 19 20.2H5Q3 20.2 3 18V6Q3 3.8 5 3.8ZM3 16L8 11L12 15L15.5 11.5L21 17M16 7.5a1 1 0 1 0 .01 0',
  video: 'M5 5H14Q16 5 16 7V17Q16 19 14 19H5Q3 19 3 17V7Q3 5 5 5ZM16 10L21 7V17L16 14',
  audio: 'M3 10V14M7.5 5V19M12 2V22M16.5 7V17M21 9.5V14.5',
  select: 'M5 3L20 12L13 13.5L10 21Z',
  hand: 'M8.3 12V5.4a1.6 1.6 0 0 1 3.2 0V10V3.6a1.6 1.6 0 0 1 3.2 0V10V5a1.6 1.6 0 0 1 3.2 0V11V7.8a1.6 1.6 0 0 1 3.2 0V14Q21 21 14 21Q9 21 6 17L2.7 12.7Q1.6 10.3 4.3 10.4L8.3 14Z',
  add: 'M5 12H19M12 5V19', minus: 'M5 12H19', close: 'M6 6L18 18M6 18L18 6',
  down: 'M6 9L12 15L18 9', right: 'M9 6L15 12L9 18', left: 'M15 6L9 12L15 18',
  play: 'M7 4L20 12L7 20Z', stop: 'M5 5H19V19H5Z',
  more: 'M5 12H5.1M12 12H12.1M19 12H19.1',
  copy: 'M9 9H20V21H9ZM15 6V3H4V15H6',
  cut: 'M5 6a3 3 0 1 0 0-.1M5 18a3 3 0 1 0 0-.1M8 8L20 20M8 16L20 4',
  trash: 'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
  undo: 'M4 10L9 5M4 10L9 15M5 10H14Q20 10 20 16V19',
  redo: 'M20 10L15 5M20 10L15 15M19 10H10Q4 10 4 16V19',
  download: 'M4 15V20H20V15M12 3V15M7 10L12 15L17 10',
  upload: 'M4 15V20H20V15M12 3V15M7 8L12 3L17 8',
  fit: 'M3 9V4H8M16 4H21V9M3 15V20H8M16 20H21V15M8 8H16V16H8Z',
  expand: 'M14 4H20V10M4 14V20H10M20 4L13 11M4 20L11 13',
  shrink: 'M13 5V11H19M5 13H11V19M20 4L13 11M4 20L11 13',
  arrange: 'M3 8H10V16H3ZM15 3H21V9H15ZM15 15H21V21H15ZM10 12H12.5V6H15M12.5 12V18H15',
  presets: 'M5 4H19V21L12 16L5 21Z',
  ai: 'M10 4Q10.9 12.1 19 13Q10.9 13.9 10 22Q9.1 13.9 1 13Q9.1 12.1 10 4ZM19 1V9M15 5H23',
  check: 'M4 12L9 17L20 6',
  refresh: 'M20 9A8 8 0 1 0 20 15M20 4V9H15',
  options: 'M4 7H9M14 7H20M4 17H12M17 17H20M9 4V10M16 14V20',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6V12L16 14',
  history: 'M4 10A8.5 8.5 0 1 1 5 17M4 4V10H10M12 7V12L15 14',
  help: 'M12 21A9 9 0 1 0 12 3A9 9 0 1 0 12 21ZM9 9Q9 6 12 6Q15 6 15 9C15 12 12 11 12 14M12 17V17.2',
  warning: 'M12 3L22 21H2ZM12 9V14M12 17V17.2',
  link: 'M10 8L13 5A4.2 4.2 0 0 1 19 11L16 14M14 16L11 19A4.2 4.2 0 0 1 5 13L8 10M9 15L15 9',
  search: 'M10 17A7 7 0 1 0 10 3A7 7 0 1 0 10 17ZM15 15L21 21',
  map: 'M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21ZM9 3V18M15 6V21',
  save: 'M4 3H16L20 7V21H4ZM8 3V9H16V3M8 21V14H16V21',
  plugin: 'M6 8V15H9V18H15V15H18V8ZM9 8V3M15 8V3M12 18V22',
  edit: 'M4 16L16 4Q18 2 20 4Q22 6 20 8L8 20L3 21ZM14 6L18 10',
  grid: 'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z'
};

export function Icon({ name, size = 16, className = '' }) {
  return <svg className={'mi-icon ' + className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
    fill={name === 'play' || name === 'stop' ? 'currentColor' : 'none'} stroke="currentColor"
    strokeWidth={name === 'canvas' ? 2.35 : name === 'more' ? 3.8 : 1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name] || (name.startsWith('if') ? paths.branch : undefined)} />
  </svg>;
}
export function Brand({dark}) {
  const gradient=React.useId();
  return <svg className="mi-icon mi-brand" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <defs><linearGradient id={gradient}>
      <stop stopColor={dark?'#5ef0cf':'#008476'}/>
      <stop offset=".6" stopColor={dark?'#82afff':'#3268d8'}/>
      <stop offset="1" stopColor={dark?'#c5a2ff':'#8150d5'}/>
    </linearGradient></defs>
    <path d={paths.canvas} fill="none" stroke={'url(#'+gradient+')'} strokeWidth="2.35" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export function Button({ icon, label, children, className = '', size, ...props }) {
  return <button type="button" aria-label={label} title={label}
    className={'mi-btn ' + (!children ? 'mi-square ' : '') + className} {...props}>
    {icon && <Icon name={icon} size={size} />}{children}
  </button>;
}

export function WelcomeArt() {
  return <svg className="mi-art" viewBox="0 0 226 88" fill="none" aria-hidden="true">
    <g strokeWidth="1.7">
      <path d="M45 41C70 41 65 32 91 32" stroke="var(--text)" />
      <path d="M137 32C159 32 155 19 177 19" stroke="var(--image)" />
      <path d="M137 32C162 32 150 67 177 67" stroke="var(--image)" />
    </g>
    {['text','image','video','audio'].map((kind,i) => {
      const [x,y] = [[4,22],[91,11],[177,2],[177,50]][i];
      return <g key={kind} transform={'translate('+x+' '+y+')'} data-kind={kind}>
        <rect width={i===1?46:41} height={i===1?44:36} rx="9" fill="var(--card)" stroke="var(--edge)" />
        <g transform={i===1?'translate(12 11)':'translate(11 8)'} color="var(--type)">
          <Icon name={kind} size={i===1?22:20}/>
        </g>
        <circle cx={i>1?0:i===1?46:41} cy={i===0?19:i===1?21:17} r="3.6" fill={i>1?'var(--image)':'var(--type)'} stroke="var(--card)" />
        {i===1 && <circle cy="21" r="3.6" fill="var(--text)" stroke="var(--card)" />}
      </g>;
    })}
  </svg>;
}
