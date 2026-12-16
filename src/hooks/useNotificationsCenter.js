import { useState } from 'react';
import { inferNotificationMeta } from '../utils/notificationHelpers.js';

/**
 * Central de notificações: filtro da lista e abertura do item na tela correspondente.
 */
export function useNotificationsCenter({ setActiveTab, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowSleepPanel, setState, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab }) {
  const [notificationsCenterOpen, setNotificationsCenterOpen] = useState(false);

  const [notificationsFilter, setNotificationsFilter] = useState('all');

  const handleOpenNotificationItem = (item) => {
    if (!item) return;
    setState((prev) => ({
      ...prev,
      notificationsInbox: (Array.isArray(prev.notificationsInbox) ? prev.notificationsInbox : []).map((n) =>
        n.id === item.id ? { ...n, read: true } : n
      )
    }));
    const inferred = inferNotificationMeta((item.title || '') + ' ' + (item.message || ''));
    const route = item.targetRoute || inferred.targetRoute || item.targetTab || 'today';

    setSelfCareModuleOpen(false);
    setStepsModuleOpen(false);
    let scrollTarget = 'TOP';

    switch (route) {
      case 'alarms':
        setActiveTab('alarms');
        break;
      case 'workout':
        setActiveTab('workout');
        break;
      case 'fasting':
        setActiveTab('nutrition');
        setNutritionSubTab('calories');
        setShowFastingPanel(true);
        scrollTarget = 'section-fasting';
        break;
      case 'water':
        setActiveTab('nutrition');
        setNutritionSubTab('water');
        break;
      case 'calories':
      case 'nutrition':
        setActiveTab('nutrition');
        setNutritionSubTab('calories');
        break;
      case 'sleep':
        setActiveTab('today');
        setTodaySubTab('overview');
        setShowSleepPanel(true);
        scrollTarget = 'section-sleep';
        break;
      case 'diary':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('notes');
        setShowDiaryPanel(true);
        scrollTarget = 'section-diary';
        break;
      case 'audio':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('audio');
        break;
      case 'notes':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('notes');
        break;
      case 'tasks':
        setActiveTab('today');
        setTodaySubTab('tasks');
        setTasksSectionMode('tasks');
        break;
      case 'finance':
        setActiveTab('today');
        setTodaySubTab('finance');
        break;
      case 'selfcare':
        setActiveTab('today');
        setTodaySubTab('overview');
        setSelfCareModuleOpen(true);
        scrollTarget = 'overlay-selfcare';
        break;
      case 'steps':
        setActiveTab('today');
        setTodaySubTab('overview');
        setStepsModuleOpen(true);
        scrollTarget = 'overlay-steps';
        break;
      case 'ambient':
        setActiveTab('today');
        setTodaySubTab('overview');
        setShowAmbientPanel(true);
        scrollTarget = 'section-ambient';
        break;
      case 'profile':
        setActiveTab('profile');
        break;
      default:
        setActiveTab(item.targetTab || 'today');
        if ((item.targetTab || 'today') === 'today') {
          setTodaySubTab('overview');
        }
        break;
    }
    setNotificationsCenterOpen(false);
    setPendingScrollTarget({ target: scrollTarget, ts: Date.now() });
  };

  return { notificationsCenterOpen, setNotificationsCenterOpen, notificationsFilter, setNotificationsFilter, handleOpenNotificationItem };
}
