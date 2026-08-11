import { createBrowserStorage } from './browserStorage';

export const createSQLiteStorage = () => createBrowserStorage('synergy-notes:sqlite:v1');
