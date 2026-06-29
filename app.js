/**
 * TaskFlow - Premium To-Do List Application
 * core logic and interactive features
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- STATE ---
  let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [];
  let currentFilter = 'all';
  let theme = localStorage.getItem('taskflow_theme') || 'dark';

  // --- DOM SELECTORS ---
  const greetingEl = document.getElementById('greeting');
  const currentDateEl = document.getElementById('current-date');
  const themeToggleBtn = document.getElementById('theme-toggle');
  
  const progressBarFill = document.getElementById('progress-bar-fill');
  const progressText = document.getElementById('progress-text');
  
  const taskForm = document.getElementById('task-form');
  const taskInput = document.getElementById('task-input');
  const taskList = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  
  const filterBtns = document.querySelectorAll('.filter-btn');
  const filterIndicator = document.getElementById('filter-indicator');
  
  const itemsLeftEl = document.getElementById('items-left');
  const clearCompletedBtn = document.getElementById('clear-completed');

  // --- INITIALIZATION ---
  function init() {
    // Set initial theme
    document.documentElement.setAttribute('data-theme', theme);
    
    // Set date & greeting
    updateDateTime();
    
    // Render initial tasks
    renderTasks();
    
    // Position the active filter indicator on load
    setTimeout(updateFilterIndicator, 100);

    // Event Listeners
    taskForm.addEventListener('submit', handleAddTask);
    themeToggleBtn.addEventListener('click', toggleTheme);
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    
    filterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const filterType = e.target.getAttribute('data-filter');
        setFilter(filterType, e.target);
      });
    });

    // Update filter indicator position on window resize
    window.addEventListener('resize', updateFilterIndicator);
  }

  // --- COMPONENT FUNCTIONS ---

  // 1. Dynamic Greeting and Date
  function updateDateTime() {
    const now = new Date();
    
    // Date formatting (e.g., "Monday, June 29")
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    currentDateEl.textContent = now.toLocaleDateString('en-US', options);

    // Dynamic greeting based on hour
    const hour = now.getHours();
    let greetingMessage = "Hello there!";
    
    if (hour < 12) {
      greetingMessage = "Good morning! 🌅";
    } else if (hour < 18) {
      greetingMessage = "Good afternoon! ☀️";
    } else {
      greetingMessage = "Good evening! 🌙";
    }
    
    greetingEl.textContent = greetingMessage;
  }

  // 2. LocalStorage Sync
  function syncStorage() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
    updateProgress();
  }

  // 3. Update Progress Bar
  function updateProgress() {
    if (tasks.length === 0) {
      progressBarFill.style.width = '0%';
      progressText.textContent = '0% Completed';
      return;
    }

    const completedCount = tasks.filter(t => t.completed).length;
    const percentage = Math.round((completedCount / tasks.length) * 100);
    
    progressBarFill.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}% Completed`;
  }

  // 4. Render Task List
  function renderTasks() {
    // Clear list
    taskList.innerHTML = '';
    
    // Filter tasks
    const filteredTasks = tasks.filter(task => {
      if (currentFilter === 'pending') return !task.completed;
      if (currentFilter === 'completed') return task.completed;
      return true; // 'all'
    });

    // Show/Hide empty state
    if (filteredTasks.length === 0) {
      emptyState.classList.remove('hidden');
      taskList.classList.add('hidden');
    } else {
      emptyState.classList.add('hidden');
      taskList.classList.remove('hidden');

      // Create task elements
      filteredTasks.forEach(task => {
        const li = createTaskElement(task);
        taskList.appendChild(li);
      });
    }

    // Update items left count
    const pendingCount = tasks.filter(t => !t.completed).length;
    itemsLeftEl.textContent = `${pendingCount} item${pendingCount !== 1 ? 's' : ''} left`;
    
    // Update progress bar
    updateProgress();
  }

  // Helper to create a single Task DOM element
  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.setAttribute('data-id', task.id);

    // Left content wrapper (checkbox + text)
    const contentDiv = document.createElement('div');
    contentDiv.className = 'task-content';

    // Label acting as custom checkbox wrapper
    const label = document.createElement('label');
    label.className = 'checkbox-wrapper';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => handleToggleTask(task.id, li));

    const customCheckbox = document.createElement('span');
    customCheckbox.className = 'custom-checkbox';
    // Checkmark SVG inside checkbox
    customCheckbox.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    `;

    label.appendChild(checkbox);
    label.appendChild(customCheckbox);

    // Task text
    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = task.text;
    textSpan.title = task.text; // Tooltip for overflow text

    contentDiv.appendChild(label);
    contentDiv.appendChild(textSpan);

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
    deleteBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        <line x1="10" y1="11" x2="10" y2="17"></line>
        <line x1="14" y1="11" x2="14" y2="17"></line>
      </svg>
    `;
    deleteBtn.addEventListener('click', () => handleDeleteTask(task.id, li));

    li.appendChild(contentDiv);
    li.appendChild(deleteBtn);

    return li;
  }

  // 5. Add Task Action
  function handleAddTask(e) {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    const newTask = {
      id: Date.now().toString(),
      text: text,
      completed: false,
      createdAt: Date.now()
    };

    tasks.unshift(newTask); // Add to beginning of array
    syncStorage();
    taskInput.value = '';
    
    // If we're on "Completed" filter, switch to "All" or "Pending" to show the new task
    if (currentFilter === 'completed') {
      const allBtn = document.getElementById('filter-all');
      setFilter('all', allBtn);
    } else {
      renderTasks();
    }
  }

  // 6. Toggle Task Completion
  function handleToggleTask(id, liElement) {
    tasks = tasks.map(task => {
      if (task.id === id) {
        return { ...task, completed: !task.completed };
      }
      return task;
    });

    syncStorage();

    // Visual updates
    const isCompleted = liElement.classList.toggle('completed');
    
    // If we are currently filtering, we should animate the task out of the view
    if (currentFilter === 'pending' && isCompleted || currentFilter === 'completed' && !isCompleted) {
      setTimeout(() => {
        liElement.classList.add('removing');
        liElement.addEventListener('animationend', () => {
          renderTasks();
        }, { once: true });
      }, 300); // Small delay to let the user see the checkbox check animation
    } else {
      // Just update progress and items left without complete rebuild for smoother animation
      const pendingCount = tasks.filter(t => !t.completed).length;
      itemsLeftEl.textContent = `${pendingCount} item${pendingCount !== 1 ? 's' : ''} left`;
      updateProgress();
    }
  }

  // 7. Delete Task Action with Animation
  function handleDeleteTask(id, liElement) {
    liElement.classList.add('removing');
    
    // Wait for the slide-out animation to finish before removing from state and DOM
    liElement.addEventListener('animationend', () => {
      tasks = tasks.filter(task => task.id !== id);
      syncStorage();
      renderTasks();
    }, { once: true });
  }

  // 8. Clear Completed Tasks
  function clearCompletedTasks() {
    const completedItems = taskList.querySelectorAll('.task-item.completed');
    
    if (completedItems.length === 0) return;

    // Animate all completed items out
    completedItems.forEach(li => li.classList.add('removing'));
    
    // Wait for the last animation to finish
    const lastCompleted = completedItems[completedItems.length - 1];
    lastCompleted.addEventListener('animationend', () => {
      tasks = tasks.filter(task => !task.completed);
      syncStorage();
      renderTasks();
    }, { once: true });
  }

  // 9. Filters
  function setFilter(filterType, filterBtn) {
    currentFilter = filterType;
    
    // Update active class
    filterBtns.forEach(btn => btn.classList.remove('active'));
    filterBtn.classList.add('active');
    
    // Slide indicator
    updateFilterIndicator();
    
    // Re-render
    renderTasks();
  }

  function updateFilterIndicator() {
    const activeBtn = document.querySelector('.filter-btn.active');
    if (!activeBtn || !filterIndicator) return;
    
    const btnRect = activeBtn.getBoundingClientRect();
    const containerRect = activeBtn.parentElement.getBoundingClientRect();
    
    // Calculate relative left offset (accounting for the 4px padding in the container)
    const leftOffset = btnRect.left - containerRect.left;
    
    filterIndicator.style.width = `${btnRect.width}px`;
    filterIndicator.style.transform = `translateX(${leftOffset - 4}px)`;
  }

  // 10. Theme Toggling
  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('taskflow_theme', theme);
  }

  // Run initial setup
  init();
});
