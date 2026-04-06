// App State
let appointments = JSON.parse(localStorage.getItem('appointments')) || [
    { id: '1', patient: 'Henry James', doctor: 'James Marry', hospital: 'Salus Center (General Hospital)', specialty: 'Dermatology', date: '2025-12-18', time: '09:00', status: 'Arrived' },
    { id: '2', patient: 'Henry James', doctor: 'James Marry', hospital: 'Ultracare (General Hospital)', specialty: 'Dermatology', date: '2025-12-18', time: '12:00', status: 'Arrived' }
];
let currentMonthOffset = 0;
let currentView = 'calendar';
let isSidebarExpanded = false;

// DOM Elements
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthDisplay = document.getElementById('current-month-display');
const appointmentTableBody = document.getElementById('appointment-table-body');
const modalOverlay = document.getElementById('modal-overlay');
const appointmentForm = document.getElementById('appointment-form');
const appContainer = document.getElementById('app-container');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initCalendar();
    renderAppointmentsList();
    
    appointmentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveAppointment();
    });
});

// --- Sidebar & Navigation Logic ---
function toggleSidebar() {
    isSidebarExpanded = !isSidebarExpanded;
    appContainer.classList.toggle('expanded', isSidebarExpanded);
}

function switchView(view) {
    currentView = view;
    document.getElementById('calendar-view').classList.toggle('hidden', view !== 'calendar');
    document.getElementById('dashboard-view').classList.toggle('hidden', view !== 'dashboard');
    
    // Update Sidebar Active State
    document.getElementById('sidemenu-calendar').classList.toggle('active', view === 'calendar');
    document.getElementById('sidemenu-dashboard').classList.toggle('active', view === 'dashboard');

    if (view === 'calendar') initCalendar();
    else renderAppointmentsList();
}

function changeZoomMode(mode) {
    console.log("Zoom mode changed to:", mode);
    // Future: Implement specific Week/Day grid logic if needed
    // For now, refresh current month to ensure UI consistency
    initCalendar();
}

// --- Calendar Logic ---
function initCalendar() {
    const today = new Date();
    const targetDate = new Date(today.getFullYear(), today.getMonth() + currentMonthOffset, 1);
    
    const monthName = targetDate.toLocaleString('default', { month: 'long' });
    currentMonthDisplay.innerText = `${monthName} ${targetDate.getDate()}, ${targetDate.getFullYear()}`;

    calendarGrid.innerHTML = '';
    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    days.forEach(day => {
        const header = document.createElement('div');
        header.className = 'day-header';
        header.innerText = day;
        calendarGrid.appendChild(header);
    });

    const firstDayIndex = targetDate.getDay();
    const lastDay = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
    const prevLastDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), 0).getDate();

    for (let i = firstDayIndex; i > 0; i--) {
        calendarGrid.appendChild(createDayCell(prevLastDay - i + 1, false, false));
    }

    for (let i = 1; i <= lastDay; i++) {
        const isToday = today.getDate() === i && today.getMonth() === targetDate.getMonth() && today.getFullYear() === targetDate.getFullYear();
        calendarGrid.appendChild(createDayCell(i, true, isToday, targetDate));
    }

    const totalCellsSoFar = calendarGrid.children.length - 7;
    const remaining = 42 - totalCellsSoFar;
    for (let i = 1; i <= remaining; i++) {
        calendarGrid.appendChild(createDayCell(i, false, false));
    }
}

function createDayCell(num, isCurrentMonth, isToday, baseDate) {
    const cell = document.createElement('div');
    cell.className = `day-cell ${isCurrentMonth ? 'current' : ''} ${isToday ? 'today' : ''}`;
    cell.innerHTML = `<div style="font-weight: 500; font-size: 0.75rem;">${num === 1 && isCurrentMonth ? 'Jan ' : ''}${num}</div>`;
    
    if (isCurrentMonth) {
        const dateStr = formatDate(new Date(baseDate.getFullYear(), baseDate.getMonth(), num));
        const dayAppts = appointments.filter(a => a.date === dateStr);
        
        dayAppts.forEach(app => {
            const bar = document.createElement('div');
            bar.className = 'appt-arrived';
            bar.innerHTML = `
                <span style="overflow: hidden; white-space: nowrap; text-overflow: ellipsis; display: flex; align-items: center; gap: 4px;">
                    <i class="fa-solid fa-person" style="font-size: 0.6rem;"></i> ${app.patient} (Arrived) ${app.time} am
                </span>
                <div style="display: flex; gap: 4px;">
                    <i class="fa-solid fa-pen" style="font-size: 0.6rem; cursor:pointer" onclick="editAppointment('${app.id}')"></i>
                    <i class="fa-solid fa-trash" style="font-size: 0.6rem; cursor:pointer" onclick="deleteAppointment('${app.id}')"></i>
                </div>
            `;
            cell.appendChild(bar);
        });
        
        cell.onclick = () => {
          openModal();
          document.getElementById('form-date').value = dateStr;
        };
    }
    return cell;
}

// --- List Logic ---
function renderAppointmentsList(filtered = null) {
    const items = filtered || appointments;
    appointmentTableBody.innerHTML = '';

    items.sort((a, b) => new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`));

    items.forEach(app => {
        const row = document.createElement('tr');
        row.style.borderBottom = '1px solid #E2E8F0';
        row.innerHTML = `
            <td style="padding: 12px 16px;"><span class="patient-blue" onclick="editAppointment('${app.id}')">${app.patient}</span></td>
            <td style="padding: 12px 16px;"><span class="doctor-blue">${app.doctor}</span></td>
            <td style="padding: 12px 16px; color: #718096; font-size: 0.8rem;">${app.hospital}</td>
            <td style="padding: 12px 16px; color: #718096; font-size: 0.8rem;">${app.specialty}</td>
            <td style="padding: 12px 16px; color: #718096;">${formatTableDate(app.date)}</td>
            <td style="padding: 12px 16px; color: #3182CE; font-size: 0.75rem;">${app.time} AM - ${addMinutes(app.time, 15)} AM</td>
            <td style="padding: 12px 16px;">
                <i class="fa-regular fa-pen-to-square" style="color: #3182CE; cursor: pointer; margin-right: 12px;" onclick="editAppointment('${app.id}')"></i>
                <i class="fa-regular fa-trash-can" style="color: #E53E3E; cursor: pointer;" onclick="deleteAppointment('${app.id}')"></i>
            </td>
        `;
        appointmentTableBody.appendChild(row);
    });
}

function filterAppointments() {
    const patientSearch = document.getElementById('search-patient').value.toLowerCase();
    const doctorSearch = document.getElementById('search-doctor').value.toLowerCase();

    const filtered = appointments.filter(app => {
        const matchesPatient = app.patient.toLowerCase().includes(patientSearch);
        const matchesDoctor = app.doctor.toLowerCase().includes(doctorSearch);
        return matchesPatient && matchesDoctor;
    });

    renderAppointmentsList(filtered);
}

// --- CRUD ---
function saveAppointment() {
    const id = document.getElementById('appointment-id').value;
    const newApp = {
        id: id || Date.now().toString(),
        patient: document.getElementById('form-patient-name').value,
        doctor: document.getElementById('form-doctor-name').value,
        hospital: document.getElementById('form-hospital-name').value,
        specialty: document.getElementById('form-specialty').value,
        date: document.getElementById('form-date').value,
        time: document.getElementById('form-time').value,
        status: 'Arrived'
    };

    if (id) {
        const idx = appointments.findIndex(a => a.id === id);
        appointments[idx] = newApp;
    } else {
        appointments.push(newApp);
    }

    localStorage.setItem('appointments', JSON.stringify(appointments));
    closeModal();
    if (currentView === 'calendar') initCalendar();
    else renderAppointmentsList();
}

function editAppointment(id) {
    const app = appointments.find(a => a.id === id);
    if (!app) return;
    openModal();
    document.getElementById('modal-title').innerText = 'Edit Appointment';
    document.getElementById('appointment-id').value = app.id;
    document.getElementById('form-patient-name').value = app.patient;
    document.getElementById('form-doctor-name').value = app.doctor;
    document.getElementById('form-hospital-name').value = app.hospital;
    document.getElementById('form-specialty').value = app.specialty;
    document.getElementById('form-date').value = app.date;
    document.getElementById('form-time').value = app.time;
}

function deleteAppointment(id) {
    if (confirm('Delete this appointment?')) {
        appointments = appointments.filter(a => a.id !== id);
        localStorage.setItem('appointments', JSON.stringify(appointments));
        if (currentView === 'calendar') initCalendar();
        else renderAppointmentsList();
    }
}

// --- Helpers ---
function openModal() {
    modalOverlay.classList.remove('hidden');
}
function closeModal(e) {
    modalOverlay.classList.add('hidden');
    appointmentForm.reset();
    document.getElementById('appointment-id').value = '';
    document.getElementById('modal-title').innerText = 'Schedule Appointment';
}
function formatDate(date) { return date.toISOString().split('T')[0]; }
function formatTableDate(date) {
    const [y, m, d] = date.split('-');
    return `${d}/${m}/${y}`;
}
function addMinutes(time, mins) {
    const [h, m] = time.split(':').map(Number);
    const date = new Date(0, 0, 0, h, m + mins);
    return date.toTimeString().slice(0, 5);
}
function changeMonth(s) { currentMonthOffset += s; initCalendar(); }
function goToToday() { currentMonthOffset = 0; initCalendar(); }
