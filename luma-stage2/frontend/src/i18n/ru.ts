/**
 * Все тексты интерфейса (русский язык). Тексты взяты из luma.py.
 * Отличие: «Далее из папки» → «Далее» и «Папка пуста 😢» → «Очередь пуста 😢»,
 * т.к. в вебе нет папки с файлами. Строки меняются в одном месте.
 */
export const ru = {
  app: {
    name: 'LUMA',
    title: 'Luma — интеллектуальная музыкальная платформа',
    description:
      'Luma — музыкальная платформа с персональными рекомендациями на основе ваших прослушиваний.',
  },
  nav: {
    home: 'Главная',
    search: 'Поиск',
    library: 'Моя медиатека',
    queue: 'Очередь',
    refreshLibrary: 'Обновить медиатеку',
    createPlaylist: 'Создать плейлист',
    profile: 'Профиль',
  },
  search: { placeholder: 'Что хочешь включить?' },
  home: {
    start: 'С чего начать',
    myPlaylists: 'Твои плейлисты',
    empty: 'В медиатеке пока ничего нет.',
  },
  collection: {
    album: 'Альбом',
    playlist: 'Плейлист',
    albumLabel: 'АЛЬБОМ',
    playlistLabel: 'ПЛЕЙЛИСТ',
    owner: 'Luma',
    empty: 'Здесь пока нет треков.',
    notFound: 'Такого плейлиста не существует.',
    play: 'Воспроизвести',
  },
  table: {
    number: '#',
    title: 'Название',
    duration: 'Длительность',
    addToPlaylist: 'Добавить в плейлист',
  },
  queue: {
    title: 'Очередь',
    nowPlaying: 'Сейчас играет',
    next: 'Далее',
    empty: 'Очередь пуста 😢',
  },
  player: {
    noTrack: 'Трек не выбран',
    noArtist: 'Исполнитель',
    allTracks: 'Все треки',
    play: 'Воспроизвести',
    pause: 'Пауза',
    prev: 'Предыдущий трек',
    next: 'Следующий трек',
    shuffle: 'Перемешать',
    shuffleOff: 'Выключить перемешивание',
    repeatOff: 'Повтор выключен',
    repeatAll: 'Повторять всё',
    repeatOne: 'Повторять трек',
    volume: 'Громкость',
    progress: 'Перемотка',
    loadError: 'Не удалось загрузить аудио',
  },
  likes: {
    add: 'Добавить в избранное',
    remove: 'Убрать из избранного',
  },
  dialogs: {
    createTitle: 'Создать плейлист',
    createLabel: 'Введите название нового плейлиста:',
    create: 'Создать',
    cancel: 'Отмена',
    addToTitle: 'Куда добавить?',
    noPlaylists: 'Сначала создайте плейлист.',
  },
  toasts: {
    libraryRefreshed: 'Медиатека обновлена',
    libraryFailed: 'Не удалось загрузить медиатеку',
    playlistCreated: (name: string): string => `Плейлист «${name}» создан`,
    trackAdded: (name: string): string => `Добавлено в «${name}»`,
    trackAlready: (name: string): string => `Трек уже есть в «${name}»`,
  },
  validation: {
    nameRequired: 'Введите название плейлиста',
    nameTooLong: 'Не длиннее 100 символов',
    nameExists: 'Плейлист с таким названием уже есть',
  },
  errors: {
    title: 'Что-то пошло не так',
    retry: 'Попробовать снова',
    notFoundTitle: 'Страница не найдена',
    notFoundText: 'Такой страницы нет. Вернитесь на главную.',
  },
  stub: (stage: number): string => `Раздел будет реализован на Этапе ${stage}.`,
  profile: { initial: 'L' },
} as const;

/** «1 трек», «2 трека», «5 треков» (в исходнике всегда «треков») */
export function tracksCount(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word = 'треков';
  if (mod10 === 1 && mod100 !== 11) {
    word = 'трек';
  } else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    word = 'трека';
  }
  return `${n} ${word}`;
}
