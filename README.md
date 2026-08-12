# Synergy Notes — мобильные деловые заметки

[![Проверка и Pages](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/ci-pages.yml/badge.svg)](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/ci-pages.yml)
[![Android APK](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/android.yml/badge.svg)](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/android.yml)

Учебное мобильное приложение для создания и ведения деловых заметок. Проект выполнен в рамках технологической практики Университета «Синергия».

- [Открыть веб-демо](https://stringerdm.github.io/synergy-notes-mobile/)
- [Открыть панель ручного QA](https://stringerdm.github.io/synergy-notes-mobile/manual-qa/)
- [Скачать Android APK](https://github.com/StringerDM/synergy-notes-mobile/releases/latest)
- [Посмотреть исходный код](https://github.com/StringerDM/synergy-notes-mobile)

![Главный экран приложения](screenshots/interface-desktop.png)

## Что умеет приложение

- создавать заметки с заголовком, датой, временем и содержанием;
- проверять обязательные поля и корректность даты/времени;
- редактировать и удалять заметки с подтверждением;
- отменять последнее удаление;
- искать по заголовку, содержанию, дате и времени;
- сортировать записи по дате и времени события;
- независимо хранить данные в SQLite и JSON-файле;
- переносить записи между режимами без потери существующих данных;
- работать полностью локально, без сервера и учётной записи.

## Два режима хранения

| Среда | Режим SQLite | Режим JSON-файлы |
|---|---|---|
| Android/iOS | таблица `notes` в `expo-sqlite` | файл `synergy-notes/notes.json` в каталоге документов приложения через `expo-file-system` |
| Веб-демо | отдельное логическое хранилище `localStorage` | второе независимое логическое хранилище `localStorage` |

В браузере применены совместимые локальные адаптеры, потому что статический GitHub Pages не предоставляет файловую систему мобильного устройства, а web-режим `expo-sqlite` требует специальных серверных заголовков. Полная нативная реализация SQLite и JSON-файла доступна в Android APK.

Данные не передаются в сеть. Вводить реальные персональные или конфиденциальные сведения в учебный прототип не требуется.

## Быстрая проверка

### В браузере

Откройте [веб-демо](https://stringerdm.github.io/synergy-notes-mobile/). При необходимости откройте панель «Хранилище» и выберите «Добавить демо-заметки». Затем создайте новую запись, найдите её через строку поиска и перенесите записи в JSON-режим.

### На Android

1. Скачайте файл `synergy-notes-mobile-preview.apk` из [последнего выпуска](https://github.com/StringerDM/synergy-notes-mobile/releases/latest).
2. Разрешите установку приложений из браузера или файлового менеджера, если Android запросит это разрешение.
3. Установите APK и повторите сценарий из браузерной проверки.

APK предназначен только для учебной проверки: он подписан тестовым ключом и не предназначен для публикации в магазине приложений.

## Локальный запуск

Требуется Node.js 22.13 или новее.

```powershell
npm ci
npm start
```

После запуска выберите Android/iOS через Expo Go либо нажмите `w` для веб-версии.

Проверка проекта одной командой:

```powershell
npm run verify
```

Она выполняет проверку типов, линтинг, 29 модульных тестов и экспорт веб-приложения.

## Ручное тестирование

В проект включена изолированная QA-лаборатория с 47 сценариями, автосохранением результатов и экспортом протокола в Markdown/JSON. На Windows она запускается командой:

```powershell
powershell -ExecutionPolicy Bypass -File .\manual-qa\Start-ManualQA.ps1
```

Подробный порядок web- и Android-проверки описан в [`manual-qa/README.md`](manual-qa/README.md). Для Android предусмотрена загрузка APK последнего выпуска с автоматической сверкой SHA-256.

## Структура

```text
App.tsx                         экран и сценарии приложения
src/components/                 редактор, карточка, панель хранилищ, диалоги
src/domain/                     модель заметки, поиск, валидация, сортировка
src/storage/StorageCoordinator  единый слой операций и переноса данных
src/storage/*.native.ts         SQLite и JSON-файл на мобильном устройстве
src/storage/*.web.ts            браузерные локальные адаптеры
screenshots/                    иллюстрации работы приложения
manual-qa/                      ручные сценарии, QA-панель и инструменты запуска
.github/workflows/              проверки, GitHub Pages и сборка Android APK
```

## Технологии

React Native, Expo SDK 57, TypeScript, `expo-sqlite`, `expo-file-system`, Jest, ESLint, GitHub Actions и GitHub Pages.

## Лицензия

Проект распространяется по лицензии MIT.
