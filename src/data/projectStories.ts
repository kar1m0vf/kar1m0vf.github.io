import type { Locale } from '../i18n';
import type { ProjectStory } from '../types';
import type { DemoId } from './work';

export const projectStories: Record<DemoId, ProjectStory> = {
  raceflow: {
    flow: ['Exit', 'Choose', 'Walk', 'Queue', 'Enter'],
    decision: 'I changed the signs and kept the gates in place.',
    reason: 'A longer walk for some fans might ease the queue for people heading home. If I opened more gates as well, I couldn’t tell how much difference the signs made.',
    tryIt: 'Switch from “Nearest entrance” to “Fixed signs”. Watch where the crowd splits and compare the wait for regular riders.',
  },
  abb: {
    flow: ['Choose', 'Send', 'Review', 'Edit', 'Resend'],
    decision: 'I kept the selected period visible during edits.',
    reason: 'If a reviewer spots a mistake, the customer needs the old selection for comparison. Resetting the form to 30 days would make that default look like the period they actually requested.',
    tryIt: 'Choose “90 days” and “Send request”, then “Edit period”. Check which period is still selected. Change it and send the request again.',
  },
  shadowops: {
    flow: ['Plan', 'Review', 'Run', 'Pause', 'Check'],
    decision: 'I paused the run instead of retrying automatically.',
    reason: 'A missing reply doesn’t mean the action failed. The duplicate charge might already be flagged. A retry would be quicker than asking someone to look, but it could repeat the same change.',
    tryIt: 'Choose “Approve & run” on the sample order. When the demo pauses, use “Check record” to find out what actually happened.',
  },
  nar: {
    flow: ['Browse', 'Pick', 'Save', 'Reset', 'Return'],
    decision: 'I let you start over without losing your favourite.',
    reason: 'You might be pricing three cakes for a party, then come back for just one. In this demo, starting over resets that quantity to one. The heart is a separate choice: you still like the cake.',
    tryIt: 'Open the chocolate cake, tap “Save” and increase the quantity. Choose “Start over”, then reopen the cake and compare the heart and the quantity.',
  },
  trendyol: {
    flow: ['Price', 'Target', 'Match', 'Time', 'Alert'],
    decision: 'I made the demo show why an alert stays silent.',
    reason: 'Late at night, silence could mean the price is still too high or that you’ve muted alerts. I let you change one setting while keeping the sample price fixed, so you can tell the difference.',
    tryIt: 'Move the current price below your target. Choose “Check price” with “Quiet hours” on, then turn them off and repeat the check.',
  },
  blaster: {
    flow: ['Choose', 'Play', 'Dodge', 'Learn', 'Retry'],
    decision: 'I let you steer and aim with one thumb.',
    reason: 'On a phone, dragging to steer already takes a thumb. Adding a fire button would ask for a second one. With automatic fire, where you steer decides both what you hit and what you dodge.',
    tryIt: 'Choose “Play 15 seconds”. Steer into line with a target, then dodge. Use “Retry” or “Run again” to try a different path.',
  },
};

const russianStories: Record<DemoId, ProjectStory> = {
  raceflow: {
    flow: ['Финиш', 'Выбор', 'Путь', 'Очередь', 'Вход'],
    decision: 'Я поменял указатели, но оставил те же турникеты.',
    reason: 'Если часть зрителей пройдёт чуть дальше, те, кто просто едет домой, могут меньше ждать в очереди. Если одновременно открыть дополнительные турникеты, уже не поймёшь, помогли ли сами указатели.',
    tryIt: 'Сначала выберите «Ближайший вход», затем «По указателям». Посмотрите, как зрители распределились между станциями и сколько теперь ждут обычные пассажиры.',
  },
  abb: {
    flow: ['Период', 'Запрос', 'Сверка', 'Правка', 'Повтор'],
    decision: 'При правке запроса выбранный период остаётся на экране.',
    reason: 'Если при проверке нашли ошибку, клиенту важно видеть, что он запрашивал. Если бы форма сама вернулась к 30 дням, это значение легко было бы принять за свой выбор.',
    tryIt: 'Выберите 90 дней, отправьте запрос и вернитесь к выбору периода. Какой срок отмечен? Выберите другой и отправьте запрос ещё раз.',
  },
  shadowops: {
    flow: ['План', 'Допуск', 'Запуск', 'Пауза', 'Сверка'],
    decision: 'Если нет подтверждения, я ставлю процесс на паузу.',
    reason: 'Отсутствие ответа ещё не значит, что действие не прошло: система могла уже пометить повторное списание. Запустить шаг заново быстрее, чем попросить человека проверить запись, но тогда одно и то же изменение может пройти дважды.',
    tryIt: 'Одобрите запуск в примере с двойным списанием. Когда процесс встанет на паузу, проверьте запись: появилась ли отметка на самом деле?',
  },
  nar: {
    flow: ['Каталог', 'Выбор', 'Сердце', 'Сброс', 'Возврат'],
    decision: 'Начать заново можно, не теряя любимый торт.',
    reason: 'Сегодня вы прикидываете, сколько будут стоить три торта на праздник, а завтра решаете взять один. В демо сброс возвращает количество к одному. А сердечко остаётся: торт ведь не разонравился.',
    tryIt: 'Откройте карточку шоколадного торта, добавьте его в избранное и увеличьте количество. Начните заново и снова откройте торт. Что стало с сердечком, а что с количеством?',
  },
  trendyol: {
    flow: ['Цена', 'Порог', 'Сверка', 'Время', 'Сигнал'],
    decision: 'Я сделал видимой причину, по которой бот молчит.',
    reason: 'Ночью уведомления может не быть по двум причинам: цена всё ещё высока или включены тихие часы. В демо можно оставить цену прежней и поменять только одну настройку, чтобы сразу понять, в чём дело.',
    tryIt: 'Опустите текущую цену ниже целевой. Проверьте цену при включённых тихих часах, затем отключите их и повторите проверку.',
  },
  blaster: {
    flow: ['Выбор', 'Старт', 'Манёвр', 'Опыт', 'Повтор'],
    decision: 'Управлять кораблём и целиться можно одним пальцем.',
    reason: 'На телефоне большой палец уже занят: им вы ведёте корабль. Для отдельной кнопки огня понадобился бы второй палец. Корабль стреляет сам, а вы одним движением выбираете, куда направить огонь и как уклониться от удара.',
    tryIt: 'Запустите игру на 15 секунд. Наведите корабль на цель, а затем уйдите в сторону. В следующей попытке пройдите другим путём.',
  },
};

export function getProjectStory(id: DemoId, locale: Locale = 'en'): ProjectStory {
  return (locale === 'ru' ? russianStories : projectStories)[id];
}
