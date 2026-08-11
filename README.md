# Synergy Notes — мобильные деловые заметки

[![Проверка и Pages](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/ci-pages.yml/badge.svg)](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/ci-pages.yml)
[![Android APK](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/android.yml/badge.svg)](https://github.com/StringerDM/synergy-notes-mobile/actions/workflows/android.yml)

Учебное мобильное приложение для создания и ведения деловых заметок. Проект выполнен в рамках технологической практики Университета «Синергия».

- [Открыть веб-демо](https://stringerdm.github.io/synergy-notes-mobile/)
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

Откройте [веб-демо](https://stringerdm.github.io/synergy-notes-mobile/). При первом запуске в SQLite-режим добавляются три демонстрационные записи. Создайте новую заметку, найдите её через строку поиска, откройте панель «Хранилище» и перенесите записи в JSON-режим.

### На Android

1. Скачайте файл `synergy-notes-mobile-preview.apk` из [последнего выпуска](https://github.com/StringerDM/synergy-notes-mobile/releases/latest).
2. Разрешите установку приложений из браузера или файлового менеджера, если Android запросит это разрешение.
3. Установите APK и повторите сценарий из браузерной проверки.

APK предназначен только для учебной проверки: он собран как предварительный выпуск и подписан тестовым ключом, поэтому не предназначен для публикации в магазине приложений.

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

Она выполняет проверку типов, линтинг, 24 модульных теста и экспорт веб-приложения.

## Структура

```text
App.tsx                         экран и сценарии приложения
src/components/                 редактор, карточка, панель хранилищ, диалоги
src/domain/                     модель заметки, поиск, валидация, сортировка
src/storage/StorageCoordinator  единый слой операций и переноса данных
src/storage/*.native.ts         SQLite и JSON-файл на мобильном устройстве
src/storage/*.web.ts            браузерные локальные адаптеры
screenshots/                    иллюстрации работы приложения
.github/workflows/              проверки, GitHub Pages и сборка Android APK
```

## Технологии

React Native, Expo SDK 57, TypeScript, `expo-sqlite`, `expo-file-system`, Jest, ESLint, GitHub Actions и GitHub Pages.

## Лицензия

Проект распространяется по лицензии MIT.
