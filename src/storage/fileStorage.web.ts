import { createBrowserStorage } from './browserStorage';

export const createFileStorage = () => createBrowserStorage('synergy-notes:json:v1');
