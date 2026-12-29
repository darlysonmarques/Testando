import { getNextAlarmOccurrence } from '../utils/alarms.js';
import { todayTraining } from '../utils/todayTraining.js';
import { flashAndScroll } from '../utils/flash.js';
import { useState } from 'react';
import { requestOpen } from '../utils/openRequest.js';

/**
 * Central de pendências: abertura do item na tela correspondente.
 */
export function useNotificationsCenter({ setActiveTab, setNutritionSubTab, setPendingScrollTarget, setSelfCareModuleOpen, setShowAmbientPanel, setShowDiaryPanel, setShowFastingPanel, setShowSleepPanel, setStepsModuleOpen, setTasksSectionMode, setTodaySubTab, setState, setWorkoutSubTab, setTodoViewFilter, setTodoAreaFilter, setTodoPriorityFilter, setTodoSearchQuery, setAlarmSubTab, setSelfCareSubTab, setSelfCareCategoryFilter, state }) {
  const [notificationsCenterOpen, setNotificationsCenterOpen] = useState(false);

  const handleOpenNotificationItem = (item) => {
    if (!item) return;
    const route = item.targetRoute || 'today';

    setSelfCareModuleOpen(false);
    setStepsModuleOpen(false);
    let scrollTarget = 'TOP';

    switch (route) {
      case 'alarms':
        setActiveTab('alarms');
        setAlarmSubTab('alarms');
        {
          // Leva até o próximo alarme que vai tocar (só os próprios da aba).
          const next = (state.alarms || [])
            .filter((al) => !al.linkedTodoId && !al.linkedFinanceId)
            .map((al) => ({ al, at: getNextAlarmOccurrence(al, state.currentRotationWeek) }))
            .filter((x) => x.at)
            .sort((a, b) => a.at - b.at)[0];
          if (next) scrollTarget = 'item-alarm-' + next.al.id;
        }
        break;
      case 'workout':
        setActiveTab('workout');
        setWorkoutSubTab('workout');
        setState((prev) => {
          const routine = todayTraining(prev).routine;
          return routine ? { ...prev, selectedRoutineId: routine.id } : prev;
        });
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
        setActiveTab('today');
        setTodaySubTab('overview');
        break;
    }
    // Leva até o item da pendência (e abre o painel dele, quando houver).
    const { type, refId } = item;
    if (type === 'debt') scrollTarget = 'section-debts';
    else if (type === 'budget') scrollTarget = 'section-budgets';
    else if (type === 'subscription') scrollTarget = 'section-subscriptions';
    else if (type === 'bill') scrollTarget = 'item-fin-' + refId;
    else if (type === 'water') scrollTarget = 'section-water-log';
    else if (type === 'todo') {
      // Filtros ligados poderiam esconder a tarefa.
      setTodoViewFilter('all');
      setTodoAreaFilter('all');
      setTodoPriorityFilter('all');
      setTodoSearchQuery('');
      scrollTarget = 'item-todo-' + refId;
    } else if (type === 'workout') {
      setWorkoutSubTab('workout');
      setState((prev) => ({ ...prev, selectedRoutineId: refId }));
    }
    if (type === 'routine' || type === 'groom') {
      setSelfCareSubTab('routines');
      setSelfCareCategoryFilter('all');
      if (type === 'routine') flashAndScroll('sc-routine-' + refId, { delayMs: 450 });
    }
    if (['debt', 'budget', 'subscription', 'bill', 'groom'].includes(type)) requestOpen(type, refId);

    setNotificationsCenterOpen(false);
    setPendingScrollTarget({ target: scrollTarget, ts: Date.now() });
  };

  return { notificationsCenterOpen, setNotificationsCenterOpen, handleOpenNotificationItem };
}
