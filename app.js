// App State
let appointments = JSON.parse(localStorage.getItem('appointments')) || [];
let currentMonthOffset = 0;
let currentView = 'calendar';

// DOM Elements
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthDisplay = document.getElementById('current-month-display');
const appointmentTableBody = document.getElementById('appointment-table-body');
const modalOverlay = document.getElementById('modal-overlay');
const appointmentForm = document.getElementById('appointment-form');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initCalendar();
    renderAppointmentsList();
    
    // Form Submission
    appointmentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveAppointment();
    });
});

// --- View Logic ---
function switchView(view) {
    currentView = view;
    const calendarSection = document.getElementById('calendar-view');
    const dashboardSection = document.getElementById('dashboard-view');
    const btnCal = document.getElementById('btn-view-calendar');
    const btnDash = document.getElementById('btn-view-dashboard');

    if (view === 'calendar') {
        calendarSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
        btnCal.classList.add('active');
        btnDash.classList.remove('active');
        initCalendar();
    } else {
        calendarSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        btnCal.classList.remove('active');
        btnDash.classList.add('active');
        renderAppointmentsList();
    }
}

// --- Calendar Logic ---
function initCalendar() {
    const today = new Date();
    const targetDate = new Date(today.getFullYear(), today.getMonth() + currentMonthOffset, 1);
    
    // Display current month & year
    const monthName = targetDate.toLocaleString('default', { month: 'long' });
    currentMonthDisplay.innerText = `${monthName} ${targetDate.getFullYear()}`;

    // Clear grid
    calendarGrid.innerHTML = '';

    // Add day headers
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    days.forEach(day => {
        const header = document.createElement('div');
        header.className = 'day-header';
        header.innerText = day;
        calendarGrid.appendChild(header);
    });

    const firstDayIndex = targetDate.getDay();
    const lastDay = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
    const prevLastDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), 0).getDate();

    // Padding for previous month
    for (let i = firstDayIndex; i > 0; i--) {
        const cell = createDayCell(prevLastDay - i + 1, true);
        calendarGrid.appendChild(cell);
    }

    // Days of current month
    for (let i = 1; i <= lastDay; i++) {
        const isToday = today.getDate() === i && today.getMonth() === targetDate.getMonth() && today.getFullYear() === targetDate.getFullYear();
        const cell = createDayCell(i, false, isToday, targetDate);
        calendarGrid.appendChild(cell);
    }

    // Padding for next month
    const totalCells = calendarGrid.children.length - 7;
    const remaining = 42 - totalCells;
    for (let i = 1; i <= remaining; i++) {
        const cell = createDayCell(i, true);
        calendarGrid.appendChild(cell);
    }
}

function createDayCell(num, dimmed, isToday = false, currentBaseDate = null) {
    const cell = document.createElement('div');
    cell.className = `day-cell ${dimmed ? 'text-muted dimmed' : ''} ${isToday ? 'today' : ''}`;
    cell.innerHTML = `<div class="day-number">${num}</div>`;
    
    if (!dimmed && currentBaseDate) {
        const dateStr = formatDate(new Date(currentBaseDate.getFullYear(), currentBaseDate.getMonth(), num));
        const dayAppointments = appointments.filter(app => app.date === dateStr);
        
        dayAppointments.forEach(app => {
            const entry = document.createElement('div');
            entry.className = 'calendar-appointment-entry';
            entry.style.cssText = "background: #E0F5EB; color: #27A768; font-size: 0.75rem; padding: 4px 8px; border-radius: 4px; margin-top: 4px; border-left: 3px solid #27A768; cursor: pointer;";
            entry.innerHTML = `<strong>${app.patient}</strong><br>${app.time} - ${app.doctor}`;
            entry.onclick = (e) => {
              e.stopPropagation();
              editAppointment(app.id);
            };
            cell.appendChild(entry);
        });

        cell.onclick = () => {
          openModal();
          document.getElementById('form-date').value = dateStr;
        };
    }
    return cell;
}

function changeMonth(step) {
    currentMonthOffset += step;
    initCalendar();
}

function goToToday() {
    currentMonthOffset = 0;
    initCalendar();
}

// --- List Logic ---
function renderAppointmentsList(filteredItems = null) {
    const items = filteredItems || appointments;
    appointmentTableBody.innerHTML = '';

    if (items.length === 0) {
        appointmentTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No appointments found.</td></tr>';
        return;
    }

    items.sort((a, b) => new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`));

    items.forEach(app => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="color: var(--primary-color); font-weight: 500;">${app.patient}</td>
            <td>${app.doctor}</td>
            <td>${app.hospital}</td>
            <td>${app.specialty}</td>
            <td>${app.date}</td>
            <td>${app.time}</td>
            <td>
                <i class="fa-regular fa-pen-to-square action-icon" style="color: var(--primary-color); cursor: pointer; margin-right: 12px;" onclick="editAppointment('${app.id}')"></i>
                <i class="fa-regular fa-trash-can action-icon" style="color: var(--danger-color); cursor: pointer;" onclick="deleteAppointment('${app.id}')"></i>
            </td>
        `;
        appointmentTableBody.appendChild(row);
    });
}

function filterAppointments() {
    const patientSearch = document.getElementById('search-patient').value.toLowerCase();
    const doctorSearch = document.getElementById('search-doctor').value.toLowerCase();
    const dateStart = document.getElementById('filter-date-start').value;
    const dateEnd = document.getElementById('filter-date-end').value;

    const filtered = appointments.filter(app => {
        const matchesPatient = app.patient.toLowerCase().includes(patientSearch);
        const matchesDoctor = app.doctor.toLowerCase().includes(doctorSearch);
        const matchesDate = (!dateStart || app.date >= dateStart) && (!dateEnd || app.date <= dateEnd);
        return matchesPatient && matchesDoctor && matchesDate;
    });

    renderAppointmentsList(filtered);
}

// --- CRUD Operations ---
function saveAppointment() {
    const id = document.getElementById('appointment-id').value;
    const appointmentData = {
        id: id || Date.now().toString(),
        patient: document.getElementById('form-patient-name').value,
        doctor: document.getElementById('form-doctor-name').value,
        hospital: document.getElementById('form-hospital-name').value,
        specialty: document.getElementById('form-specialty').value,
        date: document.getElementById('form-date').value,
        time: document.getElementById('form-time').value,
        reason: document.getElementById('form-reason').value
    };

    if (id) {
        const index = appointments.findIndex(a => a.id === id);
        appointments[index] = appointmentData;
    } else {
        appointments.push(appointmentData);
    }

    localStorage.setItem('appointments', JSON.stringify(appointments));
    closeModal();
    
    if (currentView === 'calendar') initCalendar();
    else renderAppointmentsList();
}

function editAppointment(id) {
    const app = appointments.find(a => a.id === id);
    if (!app) return;

    document.getElementById('modal-title').innerText = 'Edit Appointment';
    document.getElementById('appointment-id').value = app.id;
    document.getElementById('form-patient-name').value = app.patient;
    document.getElementById('form-doctor-name').value = app.doctor;
    document.getElementById('form-hospital-name').value = app.hospital;
    document.getElementById('form-specialty').value = app.specialty;
    document.getElementById('form-date').value = app.date;
    document.getElementById('form-time').value = app.time;
    document.getElementById('form-reason').value = app.reason;

    openModal();
}

function deleteAppointment(id) {
    if (confirm('Are you sure you want to delete this appointment?')) {
        appointments = appointments.filter(a => a.id !== id);
        localStorage.setItem('appointments', JSON.stringify(appointments));
        
        if (currentView === 'calendar') initCalendar();
        else renderAppointmentsList();
    }
}

// --- UI Helpers ---
function openModal() {
    document.getElementById('modal-title').innerText = 'Schedule Appointment';
    document.getElementById('appointment-id').value = '';
    appointmentForm.reset();
    modalOverlay.classList.add('active');
}

function closeModal(e) {
    modalOverlay.classList.remove('active');
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}
