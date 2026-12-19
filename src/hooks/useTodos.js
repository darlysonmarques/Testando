import { useState } from 'react';
import { getTodayKey } from '../utils/dates.js';
import { randSuffix, uniqueNotiId } from '../ids.js';
import { getNowTimeHHMM, getTomorrowKey } from '../utils/timeMath.js';
import { buildLinkedAlarmForTodo, getNextRecurringDateKey } from '../utils/todoHelpers.js';
import { flashAndScroll } from '../utils/flash.js';
import { normalizeEisenhowerFlag, withClassification } from '../utils/eisenhower.js';

/**
 * Tarefas (to-do): criação, conclusão, edição, subtarefas, "Meu Dia" e alarmes vinculados.
 */
export function useTodos({ findAlarmSlotConflict, setAlarmConflictWarning, setDismissedAlarmKey, setShowNewTaskCard, setState, state, triggerToast }) {
  const [todoTitle, setTodoTitle] = useState('');
  const [todoCategory, setTodoCategory] = useState('estudos'); // 'estudos' | 'treino' | 'pessoal' | 'projetos'
  const [todoPriority, setTodoPriority] = useState('high'); // 'high' | 'medium' | 'low'
  const [todoDueMode, setTodoDueMode] = useState('today'); // 'today' | 'tomorrow' | 'custom' | 'none'
  const [todoCustomDate, setTodoCustomDate] = useState(() => getTodayKey());
  const [todoRepeat, setTodoRepeat] = useState('none'); // 'none' | 'daily' | 'weekdays' | 'weekly'
  // Matriz de Eisenhower: independentes da prioridade. null = ainda não definido.
  const [todoImportant, setTodoImportant] = useState(null); // true | false | null
  const [todoUrgent, setTodoUrgent] = useState(null); // true | false | null
  const [todoSubtaskDraft, setTodoSubtaskDraft] = useState('');
  const [todoDraftSubtasks, setTodoDraftSubtasks] = useState([]);
  const [todoLayout, setTodoLayout] = useState('list'); // 'list' | 'matrix' (visualização da aba Tarefas)
  const [todoMatrixSort, setTodoMatrixSort] = useState('due'); // 'due' | 'priority' | 'time' | 'created'
  const [todoViewFilter, setTodoViewFilter] = useState('today'); // 'today' | 'all' | 'overdue' | 'done'
  const [todoAreaFilter, setTodoAreaFilter] = useState('all');
  const [todoPriorityFilter, setTodoPriorityFilter] = useState('all');
  const [todoSearchQuery, setTodoSearchQuery] = useState('');
  const [expandedTodoId, setExpandedTodoId] = useState(null);
  const [inlineSubtaskInput, setInlineSubtaskInput] = useState('');
  const [todoDueTime, setTodoDueTime] = useState('');
  const [todoAlarmEnabled, setTodoAlarmEnabled] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState(null);
  const [editTodoTitle, setEditTodoTitle] = useState('');
  const [editTodoArea, setEditTodoArea] = useState('estudos');
  const [editTodoPriority, setEditTodoPriority] = useState('medium');
  const [editTodoDueMode, setEditTodoDueMode] = useState('today');
  const [editTodoCustomDate, setEditTodoCustomDate] = useState(() => getTodayKey());
  const [editTodoDueTime, setEditTodoDueTime] = useState('');
  const [editTodoRepeat, setEditTodoRepeat] = useState('none');
  const [editTodoImportant, setEditTodoImportant] = useState(null);
  const [editTodoUrgent, setEditTodoUrgent] = useState(null);
  const [editTodoAlarmEnabled, setEditTodoAlarmEnabled] = useState(false);
  const [editTodoSubtasks, setEditTodoSubtasks] = useState([]);
  const [editTodoSubtaskDraft, setEditTodoSubtaskDraft] = useState('');

  const handleAddDraftSubtask = () => {
    const text = (todoSubtaskDraft || '').trim();
    if (!text) return;
    setTodoDraftSubtasks((prev) => [
      ...prev,
      { id: 'sub_' + Date.now() + '_' + randSuffix(6), text, done: false }
    ]);
    setTodoSubtaskDraft('');
  };

  const commitTodoCreation = (overrideAlarmFlag = null) => {
    const clean = (todoTitle || '').trim();
    if (!clean) {
      triggerToast('Digite o nome da tarefa');
      return;
    }
    const todayKey = getTodayKey();
    let dueDate = '';
    if (todoDueMode === 'today') dueDate = todayKey;
    else if (todoDueMode === 'tomorrow') dueDate = getTomorrowKey();
    else if (todoDueMode === 'custom') dueDate = todoCustomDate || todayKey;

    const cleanTime = /^\d{2}:\d{2}$/.test(String(todoDueTime || '').trim()) ? String(todoDueTime).trim() : '';
    const forceWithoutAlarm = overrideAlarmFlag === false;
    const wantsAlarm = forceWithoutAlarm ? false : Boolean(todoAlarmEnabled && cleanTime);

    if (wantsAlarm && !cleanTime) {
      triggerToast('Defina uma hora para ativar o alarme da tarefa');
      return;
    }

    const effectiveDate = dueDate || todayKey;
    if (wantsAlarm && !forceWithoutAlarm) {
      const conflict = findAlarmSlotConflict({
        dateKey: effectiveDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || []
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: { clean, dueDate, cleanTime }
        });
        return;
      }
    }

    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: clean,
      area: todoCategory,
      priority: todoPriority,
      dueDate,
      dueTime: cleanTime,
      alarmEnabled: wantsAlarm,
      myDay: todoDueMode === 'today' || dueDate === todayKey,
      repeat: todoRepeat,
      important: normalizeEisenhowerFlag(todoImportant),
      urgent: normalizeEisenhowerFlag(todoUrgent),
      completed: false,
      completedDate: '',
      subtasks: todoDraftSubtasks,
      createdAt: Date.now()
    };

    setState((prev) => {
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      const nextAlarms = wantsAlarm
        ? [...prevAlarms.filter((a) => a.linkedTodoId !== newTodo.id), buildLinkedAlarmForTodo({
            todoObj: newTodo,
            existingAlarms: prevAlarms,
            weekType: prev.currentRotationWeek
          })]
        : prevAlarms;

      return {
        ...prev,
        alarms: nextAlarms,
        todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
      };
    });

    setTodoTitle('');
    setTodoDueTime('');
    setTodoAlarmEnabled(false);
    setAlarmConflictWarning(null);
    setTodoDraftSubtasks([]);
    setTodoSubtaskDraft('');
    setTodoRepeat('none');
    setTodoImportant(null);
    setTodoUrgent(null);
    // Feedback de salvamento: fecha o Sheet, garante que a tarefa apareça na lista
    // (ajustando filtros que a esconderiam), rola até ela e a destaca.
    if (typeof setShowNewTaskCard === 'function') setShowNewTaskCard(false);
    setTodoSearchQuery('');
    setTodoAreaFilter('all');
    setTodoPriorityFilter('all');
    const isForToday = Boolean(newTodo.myDay) || newTodo.dueDate === todayKey;
    if (todoViewFilter === 'done' || todoViewFilter === 'overdue' || (todoViewFilter === 'today' && !isForToday)) {
      setTodoViewFilter('all');
    }
    flashAndScroll('item-todo-' + newTodo.id, { delayMs: 260 });
    triggerToast(wantsAlarm ? `Tarefa e alarme (${cleanTime}) salvos` : 'Tarefa adicionada');
  };

  const handleAddTodo = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    commitTodoCreation(null);
  };

  const handleToggleTodo = (todoId) => {
    const todayKey = getTodayKey();
    let xpEarned = 0;
    let spawnedNext = false;

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      const target = list.find((t) => t.id === todoId);
      if (!target) return prev;

      const nextCompleted = !target.completed;
      if (nextCompleted && !target.xpAwarded) {
        xpEarned = 15;
      }

      let updatedList = list.map((t) =>
        t.id === todoId
          ? {
              ...t,
              completed: nextCompleted,
              completedDate: nextCompleted ? todayKey : '',
              alarmEnabled: nextCompleted ? false : t.alarmEnabled,
              xpAwarded: nextCompleted ? true : t.xpAwarded
            }
          : t
      );

      let updatedAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      if (nextCompleted) {
        updatedAlarms = updatedAlarms.map((al) =>
          al.linkedTodoId === todoId ? { ...al, enabled: false } : al
        );
      }

      if (nextCompleted && target.repeat && target.repeat !== 'none') {
        const nextDue = getNextRecurringDateKey(target.dueDate || todayKey, target.repeat);
        const alreadyExists = updatedList.some(
          (item) => !item.completed && item.title === target.title && item.dueDate === nextDue
        );
        if (!alreadyExists && nextDue) {
          spawnedNext = true;
          const nextTodo = {
            ...target,
            id: 'todo_' + Date.now() + '_' + randSuffix(6),
            dueDate: nextDue,
            myDay: nextDue === todayKey,
            completed: false,
            completedDate: '',
            alarmEnabled: Boolean(target.alarmEnabled && target.dueTime),
            xpAwarded: false,
            subtasks: Array.isArray(target.subtasks)
              ? target.subtasks.map((s) => ({ ...s, done: false }))
              : [],
            createdAt: Date.now()
          };
          updatedList = [nextTodo, ...updatedList];
          if (nextTodo.alarmEnabled && nextTodo.dueTime) {
            updatedAlarms = [
              ...updatedAlarms,
              buildLinkedAlarmForTodo({
                todoObj: nextTodo,
                existingAlarms: updatedAlarms,
                weekType: prev.currentRotationWeek
              })
            ];
          }
        }
      }

      return {
        ...prev,
        alarms: updatedAlarms,
        todos: updatedList
      };
    });

    if (spawnedNext) {
      triggerToast('Próxima recorrência agendada');
    }
  };

  // Reclassifica pela Matriz: altera só importance/urgência da mesma tarefa (mesmo id, data, alarme, subtarefas).
  const handleSetTodoClassification = (todoId, { important, urgent }) => {
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      if (!list.some((t) => t.id === todoId)) return prev;
      return {
        ...prev,
        todos: list.map((t) => (t.id === todoId ? withClassification(t, { important, urgent }) : t))
      };
    });
  };

  const handleToggleTodoAlarm = (todoId) => {
    const targetTodo = (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === todoId);
    if (!targetTodo) return;

    if (!targetTodo.alarmEnabled) {
      if (!targetTodo.dueTime) {
        triggerToast('Essa tarefa não tem hora definida');
        return;
      }
      const conflict = findAlarmSlotConflict({
        dateKey: targetTodo.dueDate || getTodayKey(),
        timeHHMM: targetTodo.dueTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreLinkedTodoId: todoId
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: null
        });
        return;
      }
    }

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      const current = list.find((t) => t.id === todoId);
      if (!current) return prev;
      const nextEnabled = !current.alarmEnabled;
      const nextList = list.map((t) => (t.id === todoId ? { ...t, alarmEnabled: nextEnabled } : t));
      const updatedTodo = nextList.find((t) => t.id === todoId);
      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];

      let nextAlarms = prevAlarms;
      if (nextEnabled && updatedTodo?.dueTime) {
        const filtered = prevAlarms.filter((a) => a.linkedTodoId !== todoId);
        nextAlarms = [
          ...filtered,
          buildLinkedAlarmForTodo({
            todoObj: updatedTodo,
            existingAlarms: prevAlarms,
            weekType: prev.currentRotationWeek
          })
        ];
      } else {
        nextAlarms = prevAlarms.map((a) => (a.linkedTodoId === todoId ? { ...a, enabled: false } : a));
      }

      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextList
      };
    });
  };

  const handleToggleTodoMyDay = (todoId) => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      return {
        ...prev,
        todos: list.map((t) => {
          if (t.id !== todoId) return t;
          const nextMyDay = !t.myDay;
          return {
            ...t,
            myDay: nextMyDay,
            dueDate: nextMyDay && !t.dueDate ? todayKey : t.dueDate
          };
        })
      };
    });
  };

  const handleToggleSubtask = (todoId, subId) => {
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      let updatedSubs = null;
      const nextList = list.map((t) => {
        if (t.id !== todoId) return t;
        const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
        updatedSubs = subs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
        return {
          ...t,
          subtasks: updatedSubs
        };
      });
      const nextAlarms = updatedSubs
        ? (Array.isArray(prev.alarms) ? prev.alarms : []).map((al) =>
            al.linkedTodoId === todoId ? { ...al, taskSubtasks: updatedSubs } : al
          )
        : prev.alarms;
      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextList
      };
    });
  };

  const handleAddSubtaskToTodo = (todoId) => {
    const text = (inlineSubtaskInput || '').trim();
    if (!text) return;
    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      return {
        ...prev,
        todos: list.map((t) => {
          if (t.id !== todoId) return t;
          const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
          return {
            ...t,
            subtasks: [
              ...subs,
              { id: 'sub_' + Date.now() + '_' + randSuffix(6), text, done: false }
            ]
          };
        })
      };
    });
    setInlineSubtaskInput('');
  };

  const handleDeleteTodo = (todoId) => {
    const allTodos = Array.isArray(state.todos) ? state.todos : [];
    const removedIdx = allTodos.findIndex((t) => t.id === todoId);
    const removedTodo = removedIdx >= 0 ? allTodos[removedIdx] : null;
    const removedAlarms = (Array.isArray(state.alarms) ? state.alarms : []).filter((a) => a.linkedTodoId === todoId);
    setState((prev) => ({
      ...prev,
      alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => a.linkedTodoId !== todoId),
      todos: (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => t.id !== todoId)
    }));
    if (!removedTodo) {
      triggerToast('Tarefa removida');
      return;
    }
    triggerToast('Tarefa removida', {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            const curTodos = Array.isArray(prev.todos) ? prev.todos : [];
            if (curTodos.some((t) => t.id === removedTodo.id)) return prev;
            const nextTodos = [...curTodos];
            nextTodos.splice(Math.min(removedIdx, nextTodos.length), 0, removedTodo);
            const curAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
            const missing = removedAlarms.filter((a) => !curAlarms.some((x) => x.id === a.id));
            return { ...prev, todos: nextTodos, alarms: [...curAlarms, ...missing] };
          });
          triggerToast('Tarefa restaurada');
        }
      }
    });
  };

  const handleClearCompletedTodos = () => {
    setState((prev) => {
      const kept = (Array.isArray(prev.todos) ? prev.todos : []).filter((t) => !t.completed);
      const keptIds = new Set(kept.map((t) => t.id));
      return {
        ...prev,
        alarms: (Array.isArray(prev.alarms) ? prev.alarms : []).filter((a) => !a.linkedTodoId || keptIds.has(a.linkedTodoId)),
        todos: kept
      };
    });
    triggerToast('Concluídas limpas');
  };

  const startEditingTodo = (todoItem) => {
    if (!todoItem) return;
    // O sheet de edição mora no cartão da lista: de qualquer origem (matriz, Alarmes, busca), edita na Lista.
    setTodoLayout('list');
    const todayKey = getTodayKey();
    const tomorrowKey = getTomorrowKey();
    let mode = 'none';
    let cDate = todayKey;
    if (todoItem.dueDate === todayKey) mode = 'today';
    else if (todoItem.dueDate === tomorrowKey) mode = 'tomorrow';
    else if (todoItem.dueDate) {
      mode = 'custom';
      cDate = todoItem.dueDate;
    }
    setEditingTodoId(todoItem.id);
    setEditTodoTitle(todoItem.title || '');
    setEditTodoArea(todoItem.area || 'estudos');
    setEditTodoPriority(todoItem.priority || 'medium');
    setEditTodoDueMode(mode);
    setEditTodoCustomDate(cDate);
    setEditTodoDueTime(todoItem.dueTime || '');
    setEditTodoRepeat(todoItem.repeat || 'none');
    setEditTodoImportant(normalizeEisenhowerFlag(todoItem.important));
    setEditTodoUrgent(normalizeEisenhowerFlag(todoItem.urgent));
    setEditTodoAlarmEnabled(Boolean(todoItem.alarmEnabled && !todoItem.completed && todoItem.dueTime));
    setEditTodoSubtasks(
      Array.isArray(todoItem.subtasks)
        ? todoItem.subtasks.map((s) => ({ ...s }))
        : []
    );
    setEditTodoSubtaskDraft('');
  };

  const handleSaveEditedTodo = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingTodoId) return;
    const cleanTitle = (editTodoTitle || '').trim();
    if (!cleanTitle) {
      triggerToast('Digite o nome da tarefa');
      return;
    }
    const todayKey = getTodayKey();
    let dueDate = '';
    if (editTodoDueMode === 'today') dueDate = todayKey;
    else if (editTodoDueMode === 'tomorrow') dueDate = getTomorrowKey();
    else if (editTodoDueMode === 'custom') dueDate = editTodoCustomDate || todayKey;

    const cleanTime = /^\d{2}:\d{2}$/.test(String(editTodoDueTime || '').trim()) ? String(editTodoDueTime).trim() : '';
    const wantsAlarm = Boolean(editTodoAlarmEnabled && cleanTime);

    if (wantsAlarm) {
      const targetDate = dueDate || todayKey;
      const [hh, mm] = cleanTime.split(':').map(Number);
      const [yy, mo, dd] = targetDate.split('-').map(Number);
      const targetCandidate = new Date(yy, (mo || 1) - 1, dd || 1, hh, mm, 0, 0);
      if (targetCandidate.getTime() <= Date.now()) {
        triggerToast(`Escolha uma data/hora futura para o alarme tocar (atual: ${getNowTimeHHMM()})`);
        return;
      }

      const conflict = findAlarmSlotConflict({
        dateKey: targetDate,
        timeHHMM: cleanTime,
        weekType: state.currentRotationWeek,
        alarmsList: state.alarms,
        todosList: state.todos,
        financesEntries: state.finances?.entries || [],
        ignoreLinkedTodoId: editingTodoId
      });
      if (conflict) {
        setAlarmConflictWarning({
          ...conflict,
          pendingPayload: null
        });
        return;
      }
    }

    setDismissedAlarmKey('');

    setState((prev) => {
      const list = Array.isArray(prev.todos) ? prev.todos : [];
      let updatedTodoObj = null;
      const nextTodos = list.map((t) => {
        if (t.id !== editingTodoId) return t;
        const pendingDraft = String(editTodoSubtaskDraft || '').trim();
        const finalSubtasks = [
          ...(Array.isArray(editTodoSubtasks) ? editTodoSubtasks : [])
            .map((s) => ({ ...s, text: String(s.text || '').trim() }))
            .filter((s) => s.text.length > 0),
          ...(pendingDraft
            ? [{ id: 'sub_' + Date.now() + '_' + randSuffix(6), text: pendingDraft, done: false }]
            : [])
        ];
        updatedTodoObj = {
          ...t,
          title: cleanTitle,
          area: editTodoArea,
          priority: editTodoPriority,
          dueDate,
          dueTime: cleanTime,
          alarmEnabled: wantsAlarm,
          completed: false,
          completedDate: '',
          myDay: editTodoDueMode === 'today' || dueDate === todayKey,
          repeat: editTodoRepeat,
          important: normalizeEisenhowerFlag(editTodoImportant),
          urgent: normalizeEisenhowerFlag(editTodoUrgent),
          subtasks: finalSubtasks
        };
        return updatedTodoObj;
      });

      const prevAlarms = Array.isArray(prev.alarms) ? prev.alarms : [];
      let nextAlarms = prevAlarms;
      if (updatedTodoObj) {
        if (wantsAlarm && cleanTime) {
          const freshNotiId = uniqueNotiId(prevAlarms.map((a) => a.notiId), 5000, 9000);
          const built = buildLinkedAlarmForTodo({
            todoObj: updatedTodoObj,
            existingAlarms: [],
            weekType: prev.currentRotationWeek
          });
          const withoutOld = prevAlarms.filter((a) => a.linkedTodoId !== editingTodoId);
          nextAlarms = [
            ...withoutOld,
            {
              ...built,
              notiId: freshNotiId,
              enabled: true
            }
          ];
        } else {
          nextAlarms = prevAlarms.map((a) =>
            a.linkedTodoId === editingTodoId ? { ...a, enabled: false } : a
          );
        }
      }

      return {
        ...prev,
        alarms: nextAlarms,
        todos: nextTodos
      };
    });

    const editedId = editingTodoId;
    setEditingTodoId(null);
    if (editedId) flashAndScroll('item-todo-' + editedId, { delayMs: 260 });
    triggerToast(wantsAlarm ? `Tarefa e alarme (${cleanTime}) reagendados` : 'Tarefa atualizada');
  };

  return {
    todoTitle,
    setTodoTitle,
    todoCategory,
    setTodoCategory,
    todoPriority,
    setTodoPriority,
    todoDueMode,
    setTodoDueMode,
    todoCustomDate,
    setTodoCustomDate,
    todoRepeat,
    setTodoRepeat,
    todoImportant,
    setTodoImportant,
    todoUrgent,
    setTodoUrgent,
    todoSubtaskDraft,
    setTodoSubtaskDraft,
    todoDraftSubtasks,
    setTodoDraftSubtasks,
    todoLayout,
    setTodoLayout,
    todoMatrixSort,
    setTodoMatrixSort,
    todoViewFilter,
    setTodoViewFilter,
    todoAreaFilter,
    setTodoAreaFilter,
    todoPriorityFilter,
    setTodoPriorityFilter,
    todoSearchQuery,
    setTodoSearchQuery,
    expandedTodoId,
    setExpandedTodoId,
    inlineSubtaskInput,
    setInlineSubtaskInput,
    todoDueTime,
    setTodoDueTime,
    todoAlarmEnabled,
    setTodoAlarmEnabled,
    editingTodoId,
    setEditingTodoId,
    editTodoTitle,
    setEditTodoTitle,
    editTodoArea,
    setEditTodoArea,
    editTodoPriority,
    setEditTodoPriority,
    editTodoDueMode,
    setEditTodoDueMode,
    editTodoCustomDate,
    setEditTodoCustomDate,
    editTodoDueTime,
    setEditTodoDueTime,
    editTodoRepeat,
    setEditTodoRepeat,
    editTodoImportant,
    setEditTodoImportant,
    editTodoUrgent,
    setEditTodoUrgent,
    editTodoAlarmEnabled,
    setEditTodoAlarmEnabled,
    editTodoSubtasks,
    setEditTodoSubtasks,
    editTodoSubtaskDraft,
    setEditTodoSubtaskDraft,
    handleAddDraftSubtask,
    commitTodoCreation,
    handleAddTodo,
    handleToggleTodo,
    handleSetTodoClassification,
    handleToggleTodoAlarm,
    handleToggleTodoMyDay,
    handleToggleSubtask,
    handleAddSubtaskToTodo,
    handleDeleteTodo,
    handleClearCompletedTodos,
    startEditingTodo,
    handleSaveEditedTodo
  };
}
