/* The words the scripts put on a page, in the language of that page. */
const RU = {
  'Menu': 'Меню', 'Close': 'Закрыть', 'Into the nebula': 'Сквозь туманность',
  'The light left long before we did.': 'Свет вышел задолго до нас.', 'Every spark here was once a star.': 'Каждая искра была когда-то звездой.', 'Keep going. It only looks like the end.': 'Дальше. Это только похоже на конец.',
  'source': 'исходник', 'Subtitles': 'Субтитры', 'Sound': 'Звук', 'no sound': 'без звука', 'Nothing yet': 'Пока пусто', 'Detection live': 'Ищу видео', 'Found: 1 · Filtered out: 3': 'Найдено: 1 · Отфильтровано: 3',
  'Running now': 'Сейчас качается', 'Downloads': 'Загрузки', 'Settings': 'Настройки', 'Download': 'Скачать', 'will be inside the video': 'будут внутри видео', 'Pause': 'Пауза', 'Play': 'Играть',
  'MB': 'МБ', 'Mbps': 'Мбит/с', 'fps': 'к/с', 'MB/s': 'МБ/с', 'left': 'осталось', 'Saved': 'Сохранено', 'just now': 'только что', 'Show file': 'Показать файл', 'Open': 'Открыть', 'Try again': 'Попробовать снова', 'Delete the file': 'Удалить файл',
  'Stop': 'Стоп', 'Saved. Record again': 'Сохранено. Записать ещё', 'Found one!': 'Нашёл!', 'Delivered!': 'Доставлено!',
  'Wheee!': 'Уиии!', 'Whoa. Everything is spinning.': 'Ой. Всё кружится.', 'Hey! That tickles.': 'Эй! Щекотно.', 'Again!': 'Ещё!', 'Careful now…': 'Осторожнее…',
  'Hi! You can pick me up.': 'Привет! Меня можно взять.', 'Hi! Tap me.': 'Привет! Нажмите на меня.', '8.2 GB': '8,2 ГБ',
};
const russian = document.documentElement.lang === 'ru';
export const t = (words) => (russian && RU[words]) || words;
