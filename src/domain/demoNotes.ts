import { Note } from './note';
import { getCurrentDateTime } from './noteUtils';

function shiftDate(base: Date, days: number): Date {
  const value = new Date(base);
  value.setDate(value.getDate() + days);
  return value;
}

export function createDemoNotes(now = new Date()): Note[] {
  const createdAt = now.toISOString();
  const today = getCurrentDateTime(now).date;
  const tomorrow = getCurrentDateTime(shiftDate(now, 1)).date;
  const nextWeek = getCurrentDateTime(shiftDate(now, 7)).date;

  return [
    {
      id: 'demo-weekly-meeting',
      title: 'Еженедельное совещание',
      date: today,
      time: '10:30',
      content: 'Обсудить статус задач, риски по срокам и план работ на следующую неделю.',
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-client-call',
      title: 'Встреча с заказчиком',
      date: tomorrow,
      time: '15:00',
      content: 'Подготовить прототип, список открытых вопросов и краткую презентацию решения.',
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-conference',
      title: 'Отраслевая конференция',
      date: nextWeek,
      time: '09:00',
      content: 'Регистрация участников с 08:30. Взять материалы доклада и зарядное устройство.',
      createdAt,
      updatedAt: createdAt,
    },
  ];
}
