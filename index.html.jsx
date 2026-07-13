import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from "recharts";
import {
  LayoutDashboard, Activity, SunMedium, Settings as SettingsIcon, Bell, User,
  Moon, Sun, Zap, Battery, BatteryCharging, CloudSun, Wind, Droplets,
  Thermometer, Gauge, Menu, X, ChevronRight, TrendingUp,
  AlertTriangle, CheckCircle2, Download, RotateCw,
  RotateCcw, Power, MapPin, Cpu, Wifi, BarChart3, Compass, Navigation,
  Sliders, FileText, Calendar, ShieldAlert, Leaf, DollarSign, RefreshCw,
  Pause, ArrowUpRight, PanelTop, Sunrise, Sunset,
  Gauge as GaugeIcon, CircleDot, Languages,
} from "lucide-react";

/* -------------------------------------------------------------------- */
/* Helpers & mock data generators                                       */
/* -------------------------------------------------------------------- */

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

function bellCurve(x, peak, width, max) {
  return max * Math.exp(-Math.pow(x - peak, 2) / (2 * width * width));
}

const dailyEnergy = Array.from({ length: 24 }, (_, h) => ({
  label: `${h}:00`,
  tracker: round(Math.max(0, bellCurve(h, 13, 3.4, 148) + (Math.random() * 6 - 3)), 0),
  fixed: round(Math.max(0, bellCurve(h, 13, 3.2, 108) + (Math.random() * 5 - 2.5)), 0),
}));

const weeklyEnergy = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => ({
  label: d,
  energy: round(560 + Math.sin(i) * 60 + Math.random() * 40, 0),
}));

const monthlyEnergy = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, i) => ({
  label: m,
  energy: round(11000 + bellCurve(i, 5.5, 3.4, 7000) + Math.random() * 900, 0),
}));

const lifetimeEnergy = ["2022", "2023", "2024", "2025", "2026"].map((y, i) => ({
  label: y,
  energy: round(118000 + i * 21000 + Math.random() * 4000, 0),
}));

const efficiencyComparison = Array.from({ length: 12 }, (_, h) => {
  const hour = h + 6;
  return {
    label: `${hour}:00`,
    tracker: round(Math.max(0, bellCurve(hour, 13, 3.6, 96) + Math.random() * 2), 0),
    fixed: round(Math.max(0, bellCurve(hour, 13, 3.6, 71) + Math.random() * 2), 0),
  };
});

const trackingAccuracyData = Array.from({ length: 12 }, (_, i) => ({
  label: `${i + 6}:00`,
  error: round(0.3 + Math.random() * 0.9, 2),
  accuracy: round(97.2 + Math.random() * 2.4, 2),
}));

const forecastDays = [
  { day: "Today", dayTa: "இன்று", hi: 34, lo: 24, rain: 5 },
  { day: "Tue", dayTa: "செவ்", hi: 32, lo: 23, rain: 15 },
  { day: "Wed", dayTa: "புத", hi: 31, lo: 22, rain: 30 },
  { day: "Thu", dayTa: "வியா", hi: 33, lo: 24, rain: 8 },
  { day: "Fri", dayTa: "வெள்", hi: 35, lo: 25, rain: 2 },
];

const initialAlerts = [
  { id: 1, level: "warning", icon: Thermometer,
    title: { en: "High Panel Temperature", ta: "அதிக பலகை வெப்பநிலை" },
    detail: { en: "Panel temperature reached 68°C, above nominal range.", ta: "பலகை வெப்பநிலை 68°C ஐ எட்டியது, இயல்பான வரம்பிற்கு மேல்." },
    time: { en: "12 min ago", ta: "12 நிமிடங்களுக்கு முன்" } },
  { id: 2, level: "success", icon: CheckCircle2,
    title: { en: "Tracking Recalibrated", ta: "கண்காணிப்பு மறு அளவீடு" },
    detail: { en: "Auto-calibration completed with 99.1% accuracy.", ta: "தானியங்கி அளவீடு 99.1% துல்லியத்துடன் முடிந்தது." },
    time: { en: "48 min ago", ta: "48 நிமிடங்களுக்கு முன்" } },
  { id: 3, level: "danger", icon: Battery,
    title: { en: "Low Battery Voltage", ta: "குறைந்த பேட்டரி மின்னழுத்தம்" },
    detail: { en: "Battery voltage dropped to 11.4V, charging engaged.", ta: "பேட்டரி மின்னழுத்தம் 11.4V ஆக குறைந்தது, சார்ஜிங் தொடங்கியது." },
    time: { en: "1 hr ago", ta: "1 மணி நேரத்திற்கு முன்" } },
  { id: 4, level: "warning", icon: Wind,
    title: { en: "High Wind Speed", ta: "அதிக காற்று வேகம்" },
    detail: { en: "Wind speed of 42 km/h detected — tracker holding position.", ta: "42 km/h காற்று வேகம் கண்டறியப்பட்டது — கண்காணிப்பான் நிலையில் உள்ளது." },
    time: { en: "2 hr ago", ta: "2 மணி நேரத்திற்கு முன்" } },
  { id: 5, level: "danger", icon: ShieldAlert,
    title: { en: "Motor Fault Cleared", ta: "மோட்டார் கோளாறு நீக்கப்பட்டது" },
    detail: { en: "Stepper motor stall detected and auto-resolved.", ta: "ஸ்டெப்பர் மோட்டார் ஸ்டால் கண்டறியப்பட்டு தானாக தீர்க்கப்பட்டது." },
    time: { en: "5 hr ago", ta: "5 மணி நேரத்திற்கு முன்" } },
];

/* -------------------------------------------------------------------- */
/* Translations                                                         */
/* -------------------------------------------------------------------- */

const T = {
  brandTitle: { en: "SolTrack", ta: "SolTrack" },
  brandSub: { en: "Rural Energy OS", ta: "கிராமப்புற ஆற்றல் சேவை" },
  arduinoLink: { en: "Arduino Link", ta: "Arduino இணைப்பு" },
  online: { en: "Online", ta: "இணைப்பில்" },
  villageName: { en: "Thennampatti Village", ta: "தென்னம்பட்டி கிராமம்" },
  topbarProject: { en: "Solar Monitor", ta: "சூரிய கண்காணிப்பு" },
  notifTitle: { en: "Recent Alerts", ta: "சமீபத்திய எச்சரிக்கைகள்" },
  viewAllAlerts: { en: "View all alerts", ta: "அனைத்து எச்சரிக்கைகளையும் காண்க" },
  profileName: { en: "R. Kumaresan", ta: "R. குமரேசன்" },
  profileRole: { en: "Site Engineer", ta: "தள பொறியாளர்" },
  footer1: { en: "Designed for Rural Energy Application", ta: "கிராமப்புற ஆற்றல் பயன்பாட்டிற்காக வடிவமைக்கப்பட்டது" },
  footer2: { en: "Powered by Arduino + MATLAB Simulink + PID Control", ta: "Arduino + MATLAB Simulink + PID கட்டுப்பாட்டால் இயக்கப்படுகிறது" },

  nav_dashboard: { en: "Dashboard", ta: "டாஷ்போர்டு" },
  nav_live: { en: "Live Monitoring", ta: "நேரடி கண்காணிப்பு" },
  nav_panel: { en: "Solar Panel", ta: "சூரிய பலகை" },
  nav_motor: { en: "Motor Control", ta: "மோட்டார் கட்டுப்பாடு" },
  nav_analytics: { en: "Analytics", ta: "பகுப்பாய்வு" },
  nav_weather: { en: "Weather", ta: "வானிலை" },
  nav_reports: { en: "Energy Reports", ta: "ஆற்றல் அறிக்கைகள்" },
  nav_alerts: { en: "Alerts", ta: "எச்சரிக்கைகள்" },
  nav_settings: { en: "Settings", ta: "அமைப்புகள்" },

  heroEyebrow: { en: "Smart Rural Solar Grid", ta: "ஸ்மார்ட் கிராமப்புற சூரிய கட்டமைப்பு" },
  heroTitle: { en: "Solar Energy Monitor", ta: "சூரிய ஆற்றல் கண்காணிப்பு" },
  heroDesc: {
    en: "Real-time single-axis solar tracking for off-grid rural sites — maximizing yield with closed-loop PID control, live telemetry and predictive alerts.",
    ta: "கிராமப்புற தளங்களுக்கான நேரடி ஒற்றை அச்சு சூரிய கண்காணிப்பு — PID கட்டுப்பாடு, நேரடி தரவு மற்றும் முன்கூட்டிய எச்சரிக்கைகள் மூலம் அதிகபட்ச ஆற்றல் உற்பத்தி.",
  },
  btnLive: { en: "View Live Monitoring", ta: "நேரடி கண்காணிப்பைக் காண்க" },
  btnAnalytics: { en: "View Analytics", ta: "பகுப்பாய்வைக் காண்க" },
  statEfficiency: { en: "Tracking Efficiency", ta: "கண்காணிப்பு திறன்" },
  statLiveOutput: { en: "Live Output", ta: "நேரடி வெளியீடு" },
  statTrackingMode: { en: "Tracking Mode", ta: "கண்காணிப்பு முறை" },
  modeAuto: { en: "Auto", ta: "தானியங்கி" },
  modeManual: { en: "Manual", ta: "கைமுறை" },

  cardSolarStatus: { en: "Solar Status", ta: "சூரிய நிலை" },
  cardPowerGen: { en: "Power Generation", ta: "மின் உற்பத்தி" },
  cardBattery: { en: "Battery Status", ta: "பேட்டரி நிலை" },
  cardWeather: { en: "Weather", ta: "வானிலை" },
  cardMotorStatus: { en: "Motor Status", ta: "மோட்டார் நிலை" },

  statCurrentTilt: { en: "Current Tilt", ta: "தற்போதைய சாய்வு" },
  statTargetAngle: { en: "Target Angle", ta: "இலக்கு கோணம்" },
  statSunPosition: { en: "Sun Position", ta: "சூரிய நிலை" },
  statEfficiencyShort: { en: "Efficiency", ta: "திறன்" },
  statVoltage: { en: "Voltage", ta: "மின்னழுத்தம்" },
  statCurrent: { en: "Current", ta: "மின்னோட்டம்" },
  statPower: { en: "Power", ta: "மின் திறன்" },
  statTodayEnergy: { en: "Today's Energy", ta: "இன்றைய ஆற்றல்" },
  statCharging: { en: "Charging", ta: "சார்ஜ் ஆகிறது" },
  yes: { en: "Yes", ta: "ஆம்" },
  no: { en: "No", ta: "இல்லை" },
  statBatteryHealth: { en: "Battery Health", ta: "பேட்டரி ஆரோக்கியம்" },
  statTemperature: { en: "Temperature", ta: "வெப்பநிலை" },
  statHumidity: { en: "Humidity", ta: "ஈரப்பதம்" },
  statIrradiance: { en: "Irradiance", ta: "சூரிய கதிர் வீச்சு" },
  statWindSpeed: { en: "Wind Speed", ta: "காற்றின் வேகம்" },
  statMotor: { en: "Motor", ta: "மோட்டார்" },
  running: { en: "Running", ta: "இயங்குகிறது" },
  idle: { en: "Idle", ta: "செயலற்றது" },
  statDirection: { en: "Direction", ta: "திசை" },
  statPidStatus: { en: "PID Status", ta: "PID நிலை" },
  statMode: { en: "Mode", ta: "முறை" },
  tracking: { en: "Tracking", ta: "கண்காணிக்கிறது" },
  errorLabel: { en: "Error", ta: "பிழை" },
  eastWest: { en: "East → West", ta: "கிழக்கு → மேற்கு" },
  stable: { en: "Stable", ta: "நிலையானது" },

  liveEyebrow: { en: "Real-Time", ta: "நேரடி நேரம்" },
  liveTitle: { en: "Live Monitoring", ta: "நேரடி கண்காணிப்பு" },
  liveSubtitle: { en: "Live telemetry synced with panel sensors.", ta: "பலகை உணரிகளுடன் ஒத்திசைக்கப்பட்ட நேரடி தரவு." },
  liveBadge: { en: "Live Feed", ta: "நேரடி ஊட்டம்" },
  cardSunElevation: { en: "Sun Elevation Angle", ta: "சூரிய உயர கோணம்" },
  cardPanelTilt: { en: "Panel Tilt Angle", ta: "பலகை சாய்வு கோணம்" },
  cardTrackingAccuracy: { en: "Tracking Accuracy", ta: "கண்காணிப்பு துல்லியம்" },
  cardTrackingError: { en: "Tracking Error", ta: "கண்காணிப்பு பிழை" },
  chartTiltVsTarget: { en: "Tilt vs Target — Live Trace", ta: "சாய்வு vs இலக்கு — நேரடி வரைபடம்" },

  panelEyebrow: { en: "Panel Diagnostics", ta: "பலகை கண்டறிதல்" },
  panelTitle: { en: "Solar Panel", ta: "சூரிய பலகை" },
  panelSubtitle: { en: "Thermal, efficiency and energy production overview.", ta: "வெப்ப, திறன் மற்றும் ஆற்றல் உற்பத்தி மேலோட்டம்." },
  cardPanelTemp: { en: "Panel Temperature", ta: "பலகை வெப்பநிலை" },
  nominalRange: { en: "Nominal range 20–65°C", ta: "இயல்பான வரம்பு 20–65°C" },
  cardPanelEfficiency: { en: "Panel Efficiency", ta: "பலகை திறன்" },
  vsBaseline: { en: "+18% vs fixed-mount baseline", ta: "நிலையான பொருத்துதலை விட +18%" },
  cardEnergyToday: { en: "Energy Produced Today", ta: "இன்று உற்பத்தி செய்யப்பட்ட ஆற்றல்" },
  panelCapacity: { en: "Panel capacity 150 W", ta: "பலகை திறன் 150 W" },
  cardEnergyProduced: { en: "Energy Produced", ta: "உற்பத்தி செய்யப்பட்ட ஆற்றல்" },
  periodDaily: { en: "Daily", ta: "தினசரி" },
  periodWeekly: { en: "Weekly", ta: "வாராந்திர" },
  periodMonthly: { en: "Monthly", ta: "மாதாந்திர" },
  periodLifetime: { en: "Lifetime", ta: "மொத்த காலம்" },

  motorEyebrow: { en: "Actuation", ta: "இயக்கம்" },
  motorTitle: { en: "Motor Control", ta: "மோட்டார் கட்டுப்பாடு" },
  motorSubtitle: { en: "Manual override and closed-loop PID tuning for the tracker actuator.", ta: "கண்காணிப்பு இயக்கிக்கான கைமுறை கட்டுப்பாடு மற்றும் PID சரிசெய்தல்." },
  cardCurrentAngle: { en: "Current Angle", ta: "தற்போதைய கோணம்" },
  cardMotorRpm: { en: "Motor RPM", ta: "மோட்டார் RPM" },
  cardMotorTemp: { en: "Motor Temperature", ta: "மோட்டார் வெப்பநிலை" },
  cardPidGain: { en: "PID Gain Values", ta: "PID ஈவு மதிப்புகள்" },
  cardActuatorControls: { en: "Actuator Controls", ta: "இயக்கி கட்டுப்பாடுகள்" },
  autoMode: { en: "Auto Mode", ta: "தானியங்கி முறை" },
  manualMode: { en: "Manual Mode", ta: "கைமுறை பயன்முறை" },
  btnTiltLeft: { en: "Tilt Left", ta: "இடதுபுறம் சாய்" },
  btnTiltRight: { en: "Tilt Right", ta: "வலதுபுறம் சாய்" },
  btnStop: { en: "Stop", ta: "நிறுத்து" },
  btnEStop: { en: "Emergency Stop", ta: "அவசர நிறுத்தம்" },
  toastMotorStopped: { en: "Motor stopped", ta: "மோட்டார் நிறுத்தப்பட்டது" },
  toastEStop: { en: "EMERGENCY STOP engaged", ta: "அவசர நிறுத்தம் இயக்கப்பட்டது" },
  toastAutoEnabled: { en: "Auto tracking enabled", ta: "தானியங்கி கண்காணிப்பு இயக்கப்பட்டது" },
  toastManualEnabled: { en: "Manual mode enabled", ta: "கைமுறை பயன்முறை இயக்கப்பட்டது" },
  dirLeft: { en: "left", ta: "இடது" },
  dirRight: { en: "right", ta: "வலது" },
  toastTiltSent: { en: "Manual tilt {dir} {amt}° sent", ta: "கைமுறை சாய்வு {dir} {amt}° அனுப்பப்பட்டது" },

  analyticsEyebrow: { en: "Insights", ta: "நுண்ணறிவுகள்" },
  analyticsTitle: { en: "Analytics", ta: "பகுப்பாய்வு" },
  analyticsSubtitle: { en: "Performance comparisons and long-term generation trends.", ta: "செயல்திறன் ஒப்பீடுகள் மற்றும் நீண்டகால உற்பத்தி போக்குகள்." },
  chartDailyEnergy: { en: "Daily Energy Generation", ta: "தினசரி ஆற்றல் உற்பத்தி" },
  chartMonthlyEnergy: { en: "Monthly Energy", ta: "மாதாந்திர ஆற்றல்" },
  chartPowerTrend: { en: "Power Output Trend", ta: "மின் வெளியீட்டு போக்கு" },
  chartFixedVsTracker: { en: "Fixed Panel vs Solar Tracker", ta: "நிலையான பலகை vs சூரிய கண்காணிப்பான்" },
  legendTracker: { en: "Tracker", ta: "கண்காணிப்பான்" },
  legendFixed: { en: "Fixed", ta: "நிலையானது" },
  chartTrackingAccuracy: { en: "Tracking Accuracy", ta: "கண்காணிப்பு துல்லியம்" },
  chartCumulativeYield: { en: "Cumulative Yield Gain", ta: "மொத்த விளைச்சல் ஆதாயம்" },
  legendTrackerGain: { en: "Tracker Gain", ta: "கண்காணிப்பு ஆதாயம்" },
  legendFixedBaseline: { en: "Fixed Baseline", ta: "நிலையான அடிப்படை" },

  weatherEyebrow: { en: "Environment", ta: "சூழல்" },
  weatherTitle: { en: "Weather", ta: "வானிலை" },
  weatherSubtitle: { en: "On-site environmental sensors and local forecast.", ta: "தள சுற்றுச்சூழல் உணரிகள் மற்றும் உள்ளூர் முன்னறிவிப்பு." },
  cardCurrentTemp: { en: "Current Temperature", ta: "தற்போதைய வெப்பநிலை" },
  cardIrradianceFull: { en: "Solar Irradiance", ta: "சூரிய கதிர் வீச்சு" },
  cardSunrise: { en: "Sunrise", ta: "சூரிய உதயம்" },
  cardSunset: { en: "Sunset", ta: "சூரிய அஸ்தமனம்" },
  cardCloudCover: { en: "Cloud Cover", ta: "மேக மூட்டம்" },
  cardUvIndex: { en: "UV Index", ta: "UV குறியீடு" },
  veryHigh: { en: "Very High", ta: "மிக அதிகம்" },
  cardPressure: { en: "Atmospheric Pressure", ta: "வளிமண்டல அழுத்தம்" },
  cardForecast: { en: "5-Day Forecast", ta: "5-நாள் முன்னறிவிப்பு" },

  reportsEyebrow: { en: "Reporting", ta: "அறிக்கையிடல்" },
  reportsTitle: { en: "Energy Reports", ta: "ஆற்றல் அறிக்கைகள்" },
  reportsSubtitle: { en: "Export summarized generation and savings for site records.", ta: "தள பதிவுகளுக்காக சுருக்கமான உற்பத்தி மற்றும் சேமிப்பை ஏற்றுமதி செய்யவும்." },
  btnGenerate: { en: "Generate PDF Report", ta: "PDF அறிக்கையை உருவாக்கு" },
  generating: { en: "Generating…", ta: "உருவாக்குகிறது…" },
  toastReportGenerated: { en: "Energy report generated — solar_report_2026-07-13.pdf", ta: "ஆற்றல் அறிக்கை உருவாக்கப்பட்டது — solar_report_2026-07-13.pdf" },
  cardCo2: { en: "CO₂ Saved", ta: "CO₂ சேமிப்பு" },
  cardMoneySaved: { en: "Money Saved", ta: "பணம் சேமிப்பு" },
  cardExtraEnergy: { en: "Extra Energy vs Fixed", ta: "நிலையானதை விட கூடுதல் ஆற்றல்" },
  cardUptime: { en: "Uptime", ta: "இயங்கும் நேரம்" },
  chartMonthlySummary: { en: "Monthly Generation Summary", ta: "மாதாந்திர உற்பத்தி சுருக்கம்" },

  alertsEyebrow: { en: "System Health", ta: "கணினி ஆரோக்கியம்" },
  alertsTitle: { en: "Alerts", ta: "எச்சரிக்கைகள்" },
  alertsSubtitle: { en: "Fault detection across battery, motor, tracking and environment.", ta: "பேட்டரி, மோட்டார், கண்காணிப்பு மற்றும் சூழலில் பிழை கண்டறிதல்." },
  noAlerts: { en: "No active alerts — system nominal.", ta: "செயலில் உள்ள எச்சரிக்கைகள் இல்லை — கணினி இயல்பாக உள்ளது." },
  labelWarning: { en: "Warning", ta: "எச்சரிக்கை" },
  labelCritical: { en: "Critical", ta: "அவசரம்" },
  labelResolved: { en: "Resolved", ta: "தீர்க்கப்பட்டது" },
  cardLowBattery: { en: "Low Battery", ta: "குறைந்த பேட்டரி" },
  descLowBattery: { en: "Trigger below 20% charge", ta: "20% க்கும் குறைவான சார்ஜில் தூண்டப்படும்" },
  cardMotorFault: { en: "Motor Fault", ta: "மோட்டார் கோளாறு" },
  descMotorFault: { en: "Stall / overcurrent detection", ta: "ஸ்டால் / அதிக மின்னோட்ட கண்டறிதல்" },
  cardTrackingFailure: { en: "Tracking Failure", ta: "கண்காணிப்பு தோல்வி" },
  descTrackingFailure: { en: "Error exceeds 5° for 10 min", ta: "10 நிமிடங்களுக்கு பிழை 5° க்கு மேல்" },
  cardHighTemp: { en: "High Temperature", ta: "அதிக வெப்பநிலை" },
  descHighTemp: { en: "Panel above 65°C", ta: "பலகை 65°C க்கு மேல்" },
  cardHighWind: { en: "High Wind Speed", ta: "அதிக காற்று வேகம்" },
  descHighWind: { en: "Above 40 km/h — parks tracker", ta: "40 km/h க்கு மேல் — கண்காணிப்பான் நிறுத்தப்படும்" },

  settingsEyebrow: { en: "Configuration", ta: "கட்டமைப்பு" },
  settingsTitle: { en: "Settings", ta: "அமைப்புகள்" },
  settingsSubtitle: { en: "Site parameters, actuator tuning and communication setup.", ta: "தள அளவுருக்கள், இயக்கி சரிசெய்தல் மற்றும் தொடர்பு அமைப்பு." },
  cardSiteLocation: { en: "Site Location", ta: "தள இருப்பிடம்" },
  fieldVillage: { en: "Village Name", ta: "கிராமத்தின் பெயர்" },
  fieldLatitude: { en: "Latitude", ta: "அட்சரேகை" },
  fieldLongitude: { en: "Longitude", ta: "தீர்க்கரேகை" },
  cardHardware: { en: "Hardware", ta: "வன்பொருள்" },
  fieldPanelCapacity: { en: "Panel Capacity", ta: "பலகை திறன்" },
  fieldMotorType: { en: "Motor Type", ta: "மோட்டார் வகை" },
  fieldArduinoPort: { en: "Arduino COM Port", ta: "Arduino COM போர்ட்" },
  cardPidParams: { en: "PID Parameters", ta: "PID அளவுருக்கள்" },
  fieldKp: { en: "Kp (Proportional)", ta: "Kp (விகிதாசார)" },
  fieldKi: { en: "Ki (Integral)", ta: "Ki (ஒருங்கிணைப்பு)" },
  fieldKd: { en: "Kd (Derivative)", ta: "Kd (வழித்தோன்றல்)" },
  cardSystem: { en: "System", ta: "கணினி" },
  fieldRefresh: { en: "Refresh Interval", ta: "புதுப்பிப்பு இடைவெளி" },
  fieldUnits: { en: "Units", ta: "அலகுகள்" },
  unitMetric: { en: "Metric", ta: "மெட்ரிக்" },
  unitImperial: { en: "Imperial", ta: "இம்பீரியல்" },
  btnSaveSettings: { en: "Save Settings", ta: "அமைப்புகளை சேமி" },
  settingsSaved: { en: "Settings saved successfully", ta: "அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன" },
};

function useT(lang) {
  return useCallback((key) => (T[key] ? T[key][lang] || T[key].en : key), [lang]);
}

/* -------------------------------------------------------------------- */
/* Small UI primitives                                                  */
/* -------------------------------------------------------------------- */

function GlassCard({ title, icon: Icon, tone = "primary", action, className = "", children }) {
  return (
    <div className={`glass-card ${className}`}>
      {(title || Icon) && (
        <div className="glass-card-head">
          <div className="glass-card-head-left">
            {Icon && (
              <span className={`icon-chip tone-${tone}`}>
                <Icon size={17} strokeWidth={2.2} />
              </span>
            )}
            {title && <h3>{title}</h3>}
          </div>
          {action}
        </div>
      )}
      <div className="glass-card-body">{children}</div>
    </div>
  );
}

function Stat({ label, value, unit, icon: Icon, tone = "default", sub }) {
  return (
    <div className="stat-item">
      <div className="stat-item-top">
        {Icon && <Icon size={14} strokeWidth={2.4} className={`stat-icon tone-${tone}`} />}
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value-row">
        <span className={`stat-value tone-${tone}`}>{value}</span>
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

function Badge({ tone = "default", children, pulse }) {
  return (
    <span className={`badge tone-${tone}`}>
      {pulse && <span className="badge-dot" />}
      {children}
    </span>
  );
}

function SectionHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="section-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Skeleton({ h = 16, w = "100%", r = 8 }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} />;
}

function CustomTooltip({ active, payload, label, unit = "" }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="ct-label">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="ct-row" style={{ color: p.color || p.stroke || p.fill }}>
          <span className="ct-dot" style={{ background: p.color || p.stroke || p.fill }} />
          {p.name}: <b>{p.value}{unit}</b>
        </p>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Nav configuration                                                    */
/* -------------------------------------------------------------------- */

const NAV_ITEMS = [
  { id: "dashboard", key: "nav_dashboard", icon: LayoutDashboard },
  { id: "live", key: "nav_live", icon: Activity },
  { id: "panel", key: "nav_panel", icon: PanelTop },
  { id: "motor", key: "nav_motor", icon: Cpu },
  { id: "analytics", key: "nav_analytics", icon: BarChart3 },
  { id: "weather", key: "nav_weather", icon: CloudSun },
  { id: "reports", key: "nav_reports", icon: FileText },
  { id: "alerts", key: "nav_alerts", icon: ShieldAlert },
  { id: "settings", key: "nav_settings", icon: SettingsIcon },
];

/* -------------------------------------------------------------------- */
/* Main App                                                             */
/* -------------------------------------------------------------------- */

export default function App() {
  const [theme, setTheme] = useState("light");
  const [lang, setLang] = useState("en");
  const [tab, setTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [energyPeriod, setEnergyPeriod] = useState("daily");
  const [trackingMode, setTrackingMode] = useState("auto");
  const [notifOpen, setNotifOpen] = useState(false);
  const t = useT(lang);

  const [tel, setTel] = useState({
    tiltAngle: 41.6, targetAngle: 43.0, sunAngle: 128, efficiency: 91.4,
    trackingAccuracy: 98.6, trackingError: 0.62,
    voltage: 19.8, current: 6.1, power: 120.8, todayEnergy: 612,
    batteryPct: 78, batteryVoltage: 12.9, charging: true, batteryHealth: 96,
    temperature: 33.4, humidity: 46, irradiance: 812, windSpeed: 14,
    motorRunning: true, motorDirection: "East → West", pidStatus: "Stable",
    motorRPM: 4.2, motorTemp: 41.2, panelTemp: 47.8,
    kp: 2.4, ki: 0.35, kd: 0.12,
  });

  const notifications = useMemo(() => initialAlerts.slice(0, 4), []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    const l = setTimeout(() => setLoading(false), 1100);
    return () => { clearInterval(t); clearTimeout(l); };
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      setTel((p) => {
        const drift = (base, amt, min, max) => clamp(base + (Math.random() * amt * 2 - amt), min, max);
        const nextSun = clamp(p.sunAngle + (Math.random() * 1.6 - 0.5), 5, 175);
        const nextTarget = clamp(p.targetAngle + (Math.random() * 0.8 - 0.4), -55, 55);
        const nextTilt = trackingMode === "auto"
          ? p.tiltAngle + clamp(nextTarget - p.tiltAngle, -1.1, 1.1)
          : p.tiltAngle;
        return {
          ...p,
          sunAngle: nextSun,
          targetAngle: nextTarget,
          tiltAngle: round(nextTilt, 2),
          efficiency: round(drift(p.efficiency, 1.1, 82, 97), 1),
          trackingAccuracy: round(drift(p.trackingAccuracy, 0.6, 95, 99.8), 2),
          trackingError: round(Math.abs(nextTarget - nextTilt), 2),
          voltage: round(drift(p.voltage, 0.4, 16, 22), 1),
          current: round(drift(p.current, 0.5, 2, 8.4), 1),
          power: round(drift(p.power, 6, 40, 148), 1),
          todayEnergy: round(p.todayEnergy + Math.random() * 1.4, 0),
          batteryPct: clamp(round(p.batteryPct + (p.charging ? 0.06 : -0.04), 1), 10, 100),
          batteryVoltage: round(drift(p.batteryVoltage, 0.15, 11.2, 13.4), 2),
          temperature: round(drift(p.temperature, 0.3, 28, 38), 1),
          humidity: round(drift(p.humidity, 1.2, 30, 65), 0),
          irradiance: round(drift(p.irradiance, 25, 200, 980), 0),
          windSpeed: round(drift(p.windSpeed, 2, 2, 38), 1),
          motorRPM: round(drift(p.motorRPM, 0.5, 0, 8), 1),
          motorTemp: round(drift(p.motorTemp, 0.4, 32, 55), 1),
          panelTemp: round(drift(p.panelTemp, 0.5, 30, 70), 1),
        };
      });
    }, 2600);
    return () => clearInterval(iv);
  }, [trackingMode]);

  const pushToast = useCallback((msg, tone = "success") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const energyDataset = {
    daily: dailyEnergy.map((d) => ({ label: d.label, energy: d.tracker })),
    weekly: weeklyEnergy,
    monthly: monthlyEnergy,
    lifetime: lifetimeEnergy,
  }[energyPeriod];

  const dateStr = now.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });
  const timeStr = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className={`app-root theme-${theme}`}>
      <style>{CSS}</style>

      {sidebarOpen && <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark"><SunMedium size={20} strokeWidth={2.4} /></span>
          <div>
            <p className="brand-title">{t("brandTitle")}</p>
            <p className="brand-sub">{t("brandSub")}</p>
          </div>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${tab === item.id ? "active" : ""}`}
              onClick={() => { setTab(item.id); setSidebarOpen(false); }}
            >
              <item.icon size={17} strokeWidth={2.1} />
              <span>{t(item.key)}</span>
              {tab === item.id && <ChevronRight size={14} className="nav-chevron" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-status">
          <div className="sidebar-status-row">
            <Wifi size={14} /> <span>{t("arduinoLink")}</span>
            <Badge tone="success" pulse>{t("online")}</Badge>
          </div>
          <p className="sidebar-village"><MapPin size={12} /> {t("villageName")}</p>
        </div>
      </aside>

      {/* Main column */}
      <div className="main-col">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn only-mobile" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>
            <div>
              <p className="topbar-project">{t("topbarProject")}</p>
              <p className="topbar-datetime">{dateStr} &nbsp;•&nbsp; {timeStr}</p>
            </div>
          </div>
          <div className="topbar-right">
            <div className="notif-wrap">
              <button className="icon-btn" onClick={() => setNotifOpen((o) => !o)}>
                <Bell size={18} />
                <span className="notif-dot" />
              </button>
              {notifOpen && (
                <div className="notif-panel">
                  <p className="notif-panel-title">{t("notifTitle")}</p>
                  {notifications.map((n) => (
                    <div key={n.id} className="notif-row">
                      <span className={`notif-icon tone-${n.level}`}><n.icon size={14} /></span>
                      <div>
                        <p className="notif-row-title">{n.title[lang]}</p>
                        <p className="notif-row-time">{n.time[lang]}</p>
                      </div>
                    </div>
                  ))}
                  <button className="notif-view-all" onClick={() => { setTab("alerts"); setNotifOpen(false); }}>
                    {t("viewAllAlerts")} <ChevronRight size={13} />
                  </button>
                </div>
              )}
            </div>
            <button
              className="icon-btn lang-btn"
              onClick={() => setLang((l) => (l === "en" ? "ta" : "en"))}
              title={lang === "en" ? "தமிழுக்கு மாறு" : "Switch to English"}
            >
              <Languages size={16} />
              <span className="lang-label">{lang === "en" ? "EN" : "TA"}</span>
            </button>
            <button className="icon-btn" onClick={() => setTheme((th) => (th === "light" ? "dark" : "light"))}>
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <div className="profile-chip">
              <span className="profile-avatar"><User size={16} /></span>
              <div className="only-desktop">
                <p className="profile-name">{t("profileName")}</p>
                <p className="profile-role">{t("profileRole")}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="content">
          {loading ? <LoadingState /> : (
            <>
              {tab === "dashboard" && <DashboardTab tel={tel} trackingMode={trackingMode} setTab={setTab} t={t} lang={lang} />}
              {tab === "live" && <LiveMonitoringTab tel={tel} t={t} />}
              {tab === "panel" && <SolarPanelTab tel={tel} energyPeriod={energyPeriod} setEnergyPeriod={setEnergyPeriod} energyDataset={energyDataset} t={t} />}
              {tab === "motor" && <MotorControlTab tel={tel} setTel={setTel} trackingMode={trackingMode} setTrackingMode={setTrackingMode} pushToast={pushToast} t={t} lang={lang} />}
              {tab === "analytics" && <AnalyticsTab t={t} />}
              {tab === "weather" && <WeatherTab tel={tel} t={t} lang={lang} />}
              {tab === "reports" && <ReportsTab tel={tel} pushToast={pushToast} t={t} />}
              {tab === "alerts" && <AlertsTab t={t} lang={lang} />}
              {tab === "settings" && <SettingsTab pushToast={pushToast} t={t} />}
            </>
          )}
        </main>

        <footer className="app-footer">
          <p>{t("footer1")}</p>
          <p className="app-footer-sub">{t("footer2")}</p>
        </footer>
      </div>

      {toast && (
        <div className={`toast tone-${toast.tone}`}>
          <CheckCircle2 size={16} />
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Loading skeleton state                                               */
/* -------------------------------------------------------------------- */

function LoadingState() {
  return (
    <div className="grid-cards">
      {Array.from({ length: 5 }).map((_, i) => (
        <div className="glass-card" key={i}>
          <Skeleton h={14} w="40%" />
          <div style={{ height: 12 }} />
          <Skeleton h={30} w="60%" />
          <div style={{ height: 14 }} />
          <Skeleton h={10} w="90%" />
          <div style={{ height: 8 }} />
          <Skeleton h={10} w="75%" />
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Dashboard tab                                                        */
/* -------------------------------------------------------------------- */

function DashboardTab({ tel, trackingMode, setTab, t, lang }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">{t("heroEyebrow")}</span>
          <h1>{t("heroTitle")}</h1>
          <p>{t("heroDesc")}</p>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => setTab("live")}>
              <Activity size={15} /> {t("btnLive")}
            </button>
            <button className="btn btn-ghost" onClick={() => setTab("analytics")}>
              <BarChart3 size={15} /> {t("btnAnalytics")}
            </button>
          </div>
          <div className="hero-stats">
            <div><b>{round(tel.efficiency,1)}%</b><span>{t("statEfficiency")}</span></div>
            <div><b>{round(tel.power,0)} W</b><span>{t("statLiveOutput")}</span></div>
            <div><b>{trackingMode === "auto" ? t("modeAuto") : t("modeManual")}</b><span>{t("statTrackingMode")}</span></div>
          </div>
        </div>
      </section>

      <div className="grid-cards">
        <GlassCard title={t("cardSolarStatus")} icon={Compass} tone="primary">
          <div className="stat-grid-2">
            <Stat label={t("statCurrentTilt")} value={round(tel.tiltAngle,1)} unit="°" icon={Navigation} />
            <Stat label={t("statTargetAngle")} value={round(tel.targetAngle,1)} unit="°" icon={CircleDot} tone="teal" />
            <Stat label={t("statSunPosition")} value={round(tel.sunAngle > 90 ? 180-tel.sunAngle : tel.sunAngle,0)} unit="°" icon={SunMedium} tone="amber" />
            <Stat label={t("statEfficiencyShort")} value={round(tel.efficiency,1)} unit="%" icon={TrendingUp} tone="success" />
          </div>
          <div className="card-footline">
            <Badge tone="success" pulse>{t("tracking")}</Badge>
            <span className="muted">{t("errorLabel")} {tel.trackingError}°</span>
          </div>
        </GlassCard>

        <GlassCard title={t("cardPowerGen")} icon={Zap} tone="teal">
          <div className="stat-grid-2">
            <Stat label={t("statVoltage")} value={round(tel.voltage,1)} unit="V" icon={Zap} />
            <Stat label={t("statCurrent")} value={round(tel.current,1)} unit="A" icon={Activity} tone="teal" />
            <Stat label={t("statPower")} value={round(tel.power,0)} unit="W" icon={GaugeIcon} tone="primary" />
            <Stat label={t("statTodayEnergy")} value={tel.todayEnergy.toLocaleString()} unit="Wh" icon={TrendingUp} tone="success" />
          </div>
        </GlassCard>

        <GlassCard title={t("cardBattery")} icon={BatteryCharging} tone="success">
          <div className="battery-bar-wrap">
            <div className="battery-bar"><div className="battery-bar-fill" style={{ width: `${tel.batteryPct}%` }} /></div>
            <span className="battery-pct">{round(tel.batteryPct,0)}%</span>
          </div>
          <div className="stat-grid-2">
            <Stat label={t("statCharging")} value={tel.charging ? t("yes") : t("no")} icon={BatteryCharging} tone={tel.charging ? "success" : "default"} />
            <Stat label={t("statVoltage")} value={tel.batteryVoltage} unit="V" icon={Zap} />
            <Stat label={t("statBatteryHealth")} value={tel.batteryHealth} unit="%" icon={CheckCircle2} tone="success" />
          </div>
        </GlassCard>

        <GlassCard title={t("cardWeather")} icon={CloudSun} tone="amber">
          <div className="stat-grid-2">
            <Stat label={t("statTemperature")} value={round(tel.temperature,1)} unit="°C" icon={Thermometer} tone="amber" />
            <Stat label={t("statHumidity")} value={tel.humidity} unit="%" icon={Droplets} tone="teal" />
            <Stat label={t("statIrradiance")} value={tel.irradiance} unit="W/m²" icon={SunMedium} tone="amber" />
            <Stat label={t("statWindSpeed")} value={tel.windSpeed} unit="km/h" icon={Wind} />
          </div>
        </GlassCard>

        <GlassCard title={t("cardMotorStatus")} icon={Cpu} tone="primary">
          <div className="stat-grid-2">
            <Stat label={t("statMotor")} value={tel.motorRunning ? t("running") : t("idle")} icon={Cpu} tone={tel.motorRunning ? "success" : "default"} />
            <Stat label={t("statDirection")} value={t("eastWest")} icon={Navigation} tone="teal" />
            <Stat label={t("statPidStatus")} value={t("stable")} icon={Sliders} tone="success" />
            <Stat label={t("statMode")} value={trackingMode === "auto" ? t("modeAuto") : t("modeManual")} icon={RefreshCw} tone="primary" />
          </div>
        </GlassCard>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Live monitoring tab                                                  */
/* -------------------------------------------------------------------- */

function LiveMonitoringTab({ tel, t }) {
  return (
    <>
      <SectionHeader
        eyebrow={t("liveEyebrow")}
        title={t("liveTitle")}
        subtitle={t("liveSubtitle")}
        action={<Badge tone="success" pulse>{t("liveBadge")}</Badge>}
      />
      <div className="grid-cards cols-2">
        <GlassCard icon={SunMedium} title={t("cardSunElevation")} tone="amber">
          <p className="big-metric">{round(tel.sunAngle > 90 ? 180-tel.sunAngle : tel.sunAngle,1)}°</p>
        </GlassCard>
        <GlassCard icon={Navigation} title={t("cardPanelTilt")} tone="primary">
          <p className="big-metric">{round(tel.tiltAngle,1)}°</p>
        </GlassCard>
        <GlassCard icon={CheckCircle2} title={t("cardTrackingAccuracy")} tone="success">
          <p className="big-metric">{round(tel.trackingAccuracy,1)}%</p>
        </GlassCard>
        <GlassCard icon={AlertTriangle} title={t("cardTrackingError")} tone="teal">
          <p className="big-metric">{tel.trackingError}°</p>
        </GlassCard>
      </div>

      <GlassCard title={t("chartTiltVsTarget")} icon={Activity} tone="primary" className="mt-grid">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trackingAccuracyData}>
            <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--axis-color)" />
            <YAxis tick={{ fontSize: 11 }} stroke="var(--axis-color)" />
            <Tooltip content={<CustomTooltip unit="%" />} />
            <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke="#0F62FE" strokeWidth={2.4} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </GlassCard>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Solar Panel tab                                                      */
/* -------------------------------------------------------------------- */

function SolarPanelTab({ tel, energyPeriod, setEnergyPeriod, energyDataset, t }) {
  const periods = [
    { id: "daily", key: "periodDaily" },
    { id: "weekly", key: "periodWeekly" },
    { id: "monthly", key: "periodMonthly" },
    { id: "lifetime", key: "periodLifetime" },
  ];
  return (
    <>
      <SectionHeader eyebrow={t("panelEyebrow")} title={t("panelTitle")} subtitle={t("panelSubtitle")} />
      <div className="grid-cards cols-3">
        <GlassCard title={t("cardPanelTemp")} icon={Thermometer} tone="amber">
          <p className="big-metric">{tel.panelTemp}°C</p>
          <span className="muted">{t("nominalRange")}</span>
        </GlassCard>
        <GlassCard title={t("cardPanelEfficiency")} icon={TrendingUp} tone="success">
          <p className="big-metric">{round(tel.efficiency,1)}%</p>
          <span className="muted">{t("vsBaseline")}</span>
        </GlassCard>
        <GlassCard title={t("cardEnergyToday")} icon={Zap} tone="primary">
          <p className="big-metric">{tel.todayEnergy.toLocaleString()} Wh</p>
          <span className="muted">{t("panelCapacity")}</span>
        </GlassCard>
      </div>

      <GlassCard
        title={t("cardEnergyProduced")}
        icon={BarChart3}
        tone="teal"
        className="mt-grid"
        action={
          <div className="segmented">
            {periods.map((p) => (
              <button key={p.id} className={energyPeriod === p.id ? "active" : ""} onClick={() => setEnergyPeriod(p.id)}>
                {t(p.key)}
              </button>
            ))}
          </div>
        }
      >
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={energyDataset}>
            <defs>
              <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0F62FE" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#0F62FE" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--axis-color)" />
            <YAxis tick={{ fontSize: 11 }} stroke="var(--axis-color)" />
            <Tooltip content={<CustomTooltip unit="Wh" />} />
            <Area type="monotone" dataKey="energy" name="Energy" stroke="#0F62FE" strokeWidth={2.4} fill="url(#areaFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </GlassCard>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Motor Control tab                                                    */
/* -------------------------------------------------------------------- */

function MotorControlTab({ tel, setTel, trackingMode, setTrackingMode, pushToast, t, lang }) {
  const nudge = (delta) => {
    setTel((p) => ({ ...p, targetAngle: clamp(p.targetAngle + delta, -55, 55) }));
    const dir = delta > 0 ? t("dirRight") : t("dirLeft");
    const msg = t("toastTiltSent").replace("{dir}", dir).replace("{amt}", Math.abs(delta));
    pushToast(msg, "success");
  };
  const stop = () => { setTel((p) => ({ ...p, motorRunning: false })); pushToast(t("toastMotorStopped"), "warning"); };
  const eStop = () => { setTel((p) => ({ ...p, motorRunning: false, pidStatus: "Halted" })); pushToast(t("toastEStop"), "danger"); };

  return (
    <>
      <SectionHeader eyebrow={t("motorEyebrow")} title={t("motorTitle")} subtitle={t("motorSubtitle")} />
      <div className="grid-cards cols-3">
        <GlassCard title={t("cardCurrentAngle")} icon={Navigation} tone="primary"><p className="big-metric">{round(tel.tiltAngle,1)}°</p></GlassCard>
        <GlassCard title={t("statTargetAngle")} icon={CircleDot} tone="teal"><p className="big-metric">{round(tel.targetAngle,1)}°</p></GlassCard>
        <GlassCard title={t("cardMotorRpm")} icon={RefreshCw} tone="success"><p className="big-metric">{tel.motorRPM}</p></GlassCard>
      </div>

      <div className="grid-cards cols-3 mt-grid">
        <GlassCard title={t("cardMotorTemp")} icon={Thermometer} tone="amber"><p className="big-metric">{tel.motorTemp}°C</p></GlassCard>
        <GlassCard title={t("statPidStatus")} icon={Sliders} tone="success">
          <p className="big-metric" style={{ fontSize: 22 }}>{t("stable")}</p>
        </GlassCard>
        <GlassCard title={t("cardPidGain")} icon={GaugeIcon} tone="primary">
          <div className="pid-grid">
            <div><span>Kp</span><b>{tel.kp}</b></div>
            <div><span>Ki</span><b>{tel.ki}</b></div>
            <div><span>Kd</span><b>{tel.kd}</b></div>
          </div>
        </GlassCard>
      </div>

      <GlassCard title={t("cardActuatorControls")} icon={Cpu} tone="primary" className="mt-grid">
        <div className="mode-toggle">
          <button className={trackingMode === "auto" ? "active" : ""} onClick={() => { setTrackingMode("auto"); pushToast(t("toastAutoEnabled")); }}>
            <RefreshCw size={15} /> {t("autoMode")}
          </button>
          <button className={trackingMode === "manual" ? "active" : ""} onClick={() => { setTrackingMode("manual"); pushToast(t("toastManualEnabled"), "warning"); }}>
            <Sliders size={15} /> {t("manualMode")}
          </button>
        </div>
        <div className="control-buttons">
          <button className="ctrl-btn" disabled={trackingMode !== "manual"} onClick={() => nudge(-5)}>
            <RotateCcw size={17} /> {t("btnTiltLeft")}
          </button>
          <button className="ctrl-btn" disabled={trackingMode !== "manual"} onClick={() => nudge(5)}>
            <RotateCw size={17} /> {t("btnTiltRight")}
          </button>
          <button className="ctrl-btn ctrl-warning" onClick={stop}>
            <Pause size={17} /> {t("btnStop")}
          </button>
          <button className="ctrl-btn ctrl-danger" onClick={eStop}>
            <Power size={17} /> {t("btnEStop")}
          </button>
        </div>
      </GlassCard>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Analytics tab                                                        */
/* -------------------------------------------------------------------- */

function AnalyticsTab({ t }) {
  const pieData = [
    { name: t("legendTrackerGain"), value: 68, color: "#0F62FE" },
    { name: t("legendFixedBaseline"), value: 32, color: "#2DD4BF" },
  ];
  return (
    <>
      <SectionHeader eyebrow={t("analyticsEyebrow")} title={t("analyticsTitle")} subtitle={t("analyticsSubtitle")} />
      <div className="grid-cards cols-2">
        <GlassCard title={t("chartDailyEnergy")} icon={Zap} tone="primary">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={dailyEnergy.filter((_, i) => i % 2 === 0)}>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <Tooltip content={<CustomTooltip unit="Wh" />} />
              <Bar dataKey="tracker" name="Energy" fill="#0F62FE" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard title={t("chartMonthlyEnergy")} icon={Calendar} tone="teal">
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={monthlyEnergy}>
              <defs>
                <linearGradient id="monthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <Tooltip content={<CustomTooltip unit="Wh" />} />
              <Area type="monotone" dataKey="energy" name="Energy" stroke="#2DD4BF" strokeWidth={2.2} fill="url(#monthFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard title={t("chartPowerTrend")} icon={Activity} tone="primary">
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={dailyEnergy}>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="var(--axis-color)" interval={2} />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <Tooltip content={<CustomTooltip unit=" W" />} />
              <Line type="monotone" dataKey="tracker" name="Power" stroke="#0F62FE" strokeWidth={2.2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard title={t("chartFixedVsTracker")} icon={BarChart3} tone="success">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={efficiencyComparison}>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <Tooltip content={<CustomTooltip unit="%" />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="tracker" name={t("legendTracker")} fill="#0F62FE" radius={[6, 6, 0, 0]} />
              <Bar dataKey="fixed" name={t("legendFixed")} fill="#94a3b8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard title={t("chartTrackingAccuracy")} icon={CheckCircle2} tone="teal">
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={trackingAccuracyData}>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="var(--axis-color)" />
              <YAxis tick={{ fontSize: 10 }} domain={[95, 100]} stroke="var(--axis-color)" />
              <Tooltip content={<CustomTooltip unit="%" />} />
              <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke="#22C55E" strokeWidth={2.2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard title={t("chartCumulativeYield")} icon={Leaf} tone="primary">
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Tooltip content={<CustomTooltip unit="%" />} />
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </GlassCard>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Weather tab                                                          */
/* -------------------------------------------------------------------- */

function WeatherTab({ tel, t, lang }) {
  return (
    <>
      <SectionHeader eyebrow={t("weatherEyebrow")} title={t("weatherTitle")} subtitle={t("weatherSubtitle")} />
      <div className="grid-cards cols-3">
        <GlassCard title={t("cardCurrentTemp")} icon={Thermometer} tone="amber"><p className="big-metric">{round(tel.temperature,1)}°C</p></GlassCard>
        <GlassCard title={t("statHumidity")} icon={Droplets} tone="teal"><p className="big-metric">{tel.humidity}%</p></GlassCard>
        <GlassCard title={t("cardIrradianceFull")} icon={SunMedium} tone="amber"><p className="big-metric">{tel.irradiance} W/m²</p></GlassCard>
        <GlassCard title={t("statWindSpeed")} icon={Wind} tone="primary"><p className="big-metric">{tel.windSpeed} km/h</p></GlassCard>
        <GlassCard title={t("cardSunrise")} icon={Sunrise} tone="amber"><p className="big-metric">05:52</p></GlassCard>
        <GlassCard title={t("cardSunset")} icon={Sunset} tone="primary"><p className="big-metric">18:41</p></GlassCard>
      </div>

      <div className="grid-cards cols-3 mt-grid">
        <GlassCard title={t("cardCloudCover")} icon={CloudSun} tone="teal"><p className="big-metric">22%</p></GlassCard>
        <GlassCard title={t("cardUvIndex")} icon={SunMedium} tone="amber"><p className="big-metric">8.4 <span className="muted-inline">{t("veryHigh")}</span></p></GlassCard>
        <GlassCard title={t("cardPressure")} icon={Gauge} tone="primary"><p className="big-metric">1011 hPa</p></GlassCard>
      </div>

      <GlassCard title={t("cardForecast")} icon={Calendar} tone="primary" className="mt-grid">
        <div className="forecast-row">
          {forecastDays.map((f) => (
            <div className="forecast-item" key={f.day}>
              <p className="forecast-day">{lang === "en" ? f.day : f.dayTa}</p>
              <span className="forecast-icon"><CloudSun size={26} strokeWidth={1.8} /></span>
              <p className="forecast-temp">{f.hi}° / {f.lo}°</p>
              <p className="forecast-rain"><Droplets size={11} /> {f.rain}%</p>
            </div>
          ))}
        </div>
      </GlassCard>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Reports tab                                                          */
/* -------------------------------------------------------------------- */

function ReportsTab({ tel, pushToast, t }) {
  const [generating, setGenerating] = useState(false);
  const generate = () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      pushToast(t("toastReportGenerated"));
    }, 1500);
  };
  return (
    <>
      <SectionHeader
        eyebrow={t("reportsEyebrow")}
        title={t("reportsTitle")}
        subtitle={t("reportsSubtitle")}
        action={
          <button className="btn btn-primary" onClick={generate} disabled={generating}>
            {generating ? <RefreshCw size={15} className="spin" /> : <Download size={15} />}
            {generating ? t("generating") : t("btnGenerate")}
          </button>
        }
      />
      <div className="grid-cards cols-3">
        <GlassCard title={t("statTodayEnergy")} icon={Zap} tone="primary"><p className="big-metric">{tel.todayEnergy.toLocaleString()} Wh</p></GlassCard>
        <GlassCard title={t("chartMonthlyEnergy")} icon={Calendar} tone="teal"><p className="big-metric">18.4 kWh</p></GlassCard>
        <GlassCard title={t("cardCo2")} icon={Leaf} tone="success"><p className="big-metric">142 kg</p></GlassCard>
        <GlassCard title={t("cardMoneySaved")} icon={DollarSign} tone="success"><p className="big-metric">₹1,860</p></GlassCard>
        <GlassCard title={t("cardExtraEnergy")} icon={TrendingUp} tone="primary"><p className="big-metric">+18.6%</p></GlassCard>
        <GlassCard title={t("cardUptime")} icon={CheckCircle2} tone="success"><p className="big-metric">99.2%</p></GlassCard>
      </div>

      <GlassCard title={t("chartMonthlySummary")} icon={BarChart3} tone="primary" className="mt-grid">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={monthlyEnergy}>
            <CartesianGrid strokeDasharray="3 6" stroke="var(--grid-line)" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--axis-color)" />
            <YAxis tick={{ fontSize: 11 }} stroke="var(--axis-color)" />
            <Tooltip content={<CustomTooltip unit="Wh" />} />
            <Bar dataKey="energy" name="Energy" fill="#0F62FE" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </GlassCard>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Alerts tab                                                           */
/* -------------------------------------------------------------------- */

function AlertsTab({ t, lang }) {
  const [alerts, setAlerts] = useState(initialAlerts);
  const dismiss = (id) => setAlerts((a) => a.filter((x) => x.id !== id));
  const toneLabelKey = { warning: "labelWarning", danger: "labelCritical", success: "labelResolved" };

  return (
    <>
      <SectionHeader eyebrow={t("alertsEyebrow")} title={t("alertsTitle")} subtitle={t("alertsSubtitle")} />
      <div className="alert-list">
        {alerts.length === 0 && (
          <GlassCard><p className="muted">{t("noAlerts")}</p></GlassCard>
        )}
        {alerts.map((a) => (
          <div key={a.id} className={`alert-row tone-${a.level}`}>
            <span className={`alert-icon tone-${a.level}`}><a.icon size={17} /></span>
            <div className="alert-body">
              <div className="alert-top">
                <p className="alert-title">{a.title[lang]}</p>
                <Badge tone={a.level}>{t(toneLabelKey[a.level])}</Badge>
              </div>
              <p className="alert-detail">{a.detail[lang]}</p>
              <p className="alert-time">{a.time[lang]}</p>
            </div>
            <button className="alert-dismiss" onClick={() => dismiss(a.id)}><X size={15} /></button>
          </div>
        ))}
      </div>

      <div className="grid-cards cols-3 mt-grid">
        <GlassCard title={t("cardLowBattery")} icon={Battery} tone="danger"><p className="muted">{t("descLowBattery")}</p></GlassCard>
        <GlassCard title={t("cardMotorFault")} icon={ShieldAlert} tone="warning"><p className="muted">{t("descMotorFault")}</p></GlassCard>
        <GlassCard title={t("cardTrackingFailure")} icon={AlertTriangle} tone="danger"><p className="muted">{t("descTrackingFailure")}</p></GlassCard>
        <GlassCard title={t("cardHighTemp")} icon={Thermometer} tone="warning"><p className="muted">{t("descHighTemp")}</p></GlassCard>
        <GlassCard title={t("cardHighWind")} icon={Wind} tone="warning"><p className="muted">{t("descHighWind")}</p></GlassCard>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Settings tab                                                         */
/* -------------------------------------------------------------------- */

function Field({ label, defaultValue, unit }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="field-input">
        <input defaultValue={defaultValue} />
        {unit && <span className="field-unit">{unit}</span>}
      </div>
    </label>
  );
}

function SettingsTab({ pushToast, t }) {
  return (
    <>
      <SectionHeader eyebrow={t("settingsEyebrow")} title={t("settingsTitle")} subtitle={t("settingsSubtitle")} />
      <div className="grid-cards cols-2">
        <GlassCard title={t("cardSiteLocation")} icon={MapPin} tone="primary">
          <Field label={t("fieldVillage")} defaultValue="Thennampatti" />
          <Field label={t("fieldLatitude")} defaultValue="11.3410" unit="°N" />
          <Field label={t("fieldLongitude")} defaultValue="77.7172" unit="°E" />
        </GlassCard>

        <GlassCard title={t("cardHardware")} icon={Cpu} tone="teal">
          <Field label={t("fieldPanelCapacity")} defaultValue="150" unit="W" />
          <Field label={t("fieldMotorType")} defaultValue="NEMA 23 Stepper" />
          <Field label={t("fieldArduinoPort")} defaultValue="COM5" />
        </GlassCard>

        <GlassCard title={t("cardPidParams")} icon={Sliders} tone="success">
          <Field label={t("fieldKp")} defaultValue="2.4" />
          <Field label={t("fieldKi")} defaultValue="0.35" />
          <Field label={t("fieldKd")} defaultValue="0.12" />
        </GlassCard>

        <GlassCard title={t("cardSystem")} icon={SettingsIcon} tone="primary">
          <Field label={t("fieldRefresh")} defaultValue="3" unit="sec" />
          <div className="field">
            <span>{t("fieldUnits")}</span>
            <div className="segmented" style={{ marginTop: 6 }}>
              <button className="active">{t("unitMetric")}</button>
              <button>{t("unitImperial")}</button>
            </div>
          </div>
        </GlassCard>
      </div>
      <button className="btn btn-primary mt-grid" onClick={() => pushToast(t("settingsSaved"))}>
        <CheckCircle2 size={15} /> {t("btnSaveSettings")}
      </button>
    </>
  );
}

/* -------------------------------------------------------------------- */
/* CSS                                                                  */
/* -------------------------------------------------------------------- */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Noto+Sans+Tamil:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');

* { box-sizing: border-box; }

.app-root {
  font-family: 'Poppins', 'Noto Sans Tamil', sans-serif;
  min-height: 100vh;
  display: flex;
  color: var(--text);
  background: var(--bg);
  transition: background .35s ease, color .35s ease;
  position: relative;
}

.theme-light {
  --bg: radial-gradient(circle at 15% 0%, #eef6ff 0%, #f8fafc 45%) fixed;
  --sidebar-bg: rgba(255,255,255,0.7);
  --card-bg: rgba(255,255,255,0.62);
  --card-border: rgba(15,98,254,0.12);
  --text: #0f172a;
  --text-muted: #64748b;
  --grid-line: rgba(15,23,42,0.08);
  --axis-color: #64748b;
  --topbar-bg: rgba(255,255,255,0.65);
  --input-bg: rgba(255,255,255,0.8);
  --skeleton: rgba(15,23,42,0.08);
  --shadow-card: 0 8px 30px rgba(15,23,42,0.06);
}

.theme-dark {
  --bg: radial-gradient(circle at 15% 0%, #0e1b2e 0%, #060c16 55%) fixed;
  --sidebar-bg: rgba(15,23,42,0.65);
  --card-bg: rgba(30,41,59,0.5);
  --card-border: rgba(148,163,184,0.14);
  --text: #e6edf6;
  --text-muted: #93a1b7;
  --grid-line: rgba(226,232,240,0.08);
  --axis-color: #93a1b7;
  --topbar-bg: rgba(10,16,28,0.65);
  --input-bg: rgba(15,23,42,0.55);
  --skeleton: rgba(226,232,240,0.07);
  --shadow-card: 0 10px 34px rgba(0,0,0,0.35);
}

.sidebar-scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 40; display: none; }

/* Sidebar */
.sidebar {
  width: 246px; flex-shrink: 0; position: sticky; top: 0; height: 100vh;
  background: var(--sidebar-bg); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  border-right: 1px solid var(--card-border); display: flex; flex-direction: column;
  padding: 20px 14px; z-index: 50; transition: transform .3s ease;
}
.sidebar-brand { display: flex; align-items: center; gap: 10px; padding: 6px 8px 20px; position: relative; }
.brand-mark { width: 38px; height: 38px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg,#0F62FE,#2DD4BF); color: #fff; box-shadow: 0 6px 16px rgba(15,98,254,0.35); }
.brand-title { font-weight: 700; font-size: 15px; margin: 0; letter-spacing: .2px; }
.brand-sub { font-size: 11px; color: var(--text-muted); margin: 0; }
.sidebar-close { display: none; position: absolute; right: 0; top: 6px; background: none; border: none; color: var(--text); cursor: pointer; }

.sidebar-nav { display: flex; flex-direction: column; gap: 3px; margin-top: 6px; flex: 1; }
.nav-item {
  display: flex; align-items: center; gap: 11px; padding: 10px 12px; border-radius: 12px; border: none;
  background: transparent; color: var(--text-muted); font-family: inherit; font-size: 13.5px; font-weight: 500;
  cursor: pointer; text-align: left; transition: all .2s ease; position: relative;
}
.nav-item span { flex: 1; }
.nav-item:hover { background: rgba(15,98,254,0.08); color: var(--text); }
.nav-item.active { background: linear-gradient(135deg, rgba(15,98,254,0.16), rgba(45,212,191,0.12)); color: #0F62FE; font-weight: 600; }
.theme-dark .nav-item.active { color: #6ea8ff; }
.nav-chevron { opacity: .7; }

.sidebar-status { margin-top: auto; padding: 12px; border-radius: 14px; background: rgba(34,197,94,0.08); border: 1px solid rgba(34,197,94,0.18); }
.sidebar-status-row { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--text-muted); }
.sidebar-status-row span { flex: 1; }
.sidebar-village { font-size: 11px; color: var(--text-muted); margin: 8px 0 0; display: flex; align-items: center; gap: 5px; }

/* Main column */
.main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }

.topbar {
  position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between;
  padding: 14px 24px; background: var(--topbar-bg); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--card-border);
}
.topbar-left { display: flex; align-items: center; gap: 12px; }
.topbar-project { font-weight: 600; font-size: 15px; margin: 0; }
.topbar-datetime { font-size: 11.5px; color: var(--text-muted); margin: 2px 0 0; font-family: 'JetBrains Mono', monospace; }
.topbar-right { display: flex; align-items: center; gap: 8px; position: relative; }

.icon-btn {
  min-width: 38px; height: 38px; border-radius: 12px; border: 1px solid var(--card-border); background: var(--card-bg);
  display: flex; align-items: center; justify-content: center; color: var(--text); cursor: pointer; position: relative;
  transition: transform .18s ease, background .18s ease; padding: 0 8px; gap: 6px;
}
.icon-btn:hover { transform: translateY(-1px); background: rgba(15,98,254,0.1); }
.notif-dot { position: absolute; top: 7px; right: 8px; width: 7px; height: 7px; border-radius: 50%; background: #EF4444; box-shadow: 0 0 0 2px var(--card-bg); }
.lang-label { font-size: 11.5px; font-weight: 700; font-family: 'JetBrains Mono', monospace; letter-spacing: .3px; }

.notif-wrap { position: relative; }
.notif-panel {
  position: absolute; right: 0; top: 46px; width: 300px; background: var(--card-bg); backdrop-filter: blur(20px);
  border: 1px solid var(--card-border); border-radius: 16px; padding: 14px; box-shadow: var(--shadow-card); z-index: 60;
  animation: fadeInUp .18s ease;
}
.notif-panel-title { font-size: 12px; font-weight: 600; color: var(--text-muted); margin: 0 0 10px; text-transform: uppercase; letter-spacing: .5px; }
.notif-row { display: flex; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--card-border); }
.notif-row:last-of-type { border-bottom: none; }
.notif-icon { width: 28px; height: 28px; border-radius: 9px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.notif-row-title { font-size: 12.5px; font-weight: 500; margin: 0; }
.notif-row-time { font-size: 11px; color: var(--text-muted); margin: 2px 0 0; }
.notif-view-all { width: 100%; margin-top: 10px; background: none; border: none; color: #0F62FE; font-size: 12.5px; font-weight: 600;
  display: flex; align-items: center; justify-content: center; gap: 4px; cursor: pointer; padding: 6px; font-family: inherit; }

.profile-chip { display: flex; align-items: center; gap: 9px; padding: 5px 10px 5px 5px; border-radius: 30px; background: var(--card-bg); border: 1px solid var(--card-border); }
.profile-avatar { width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg,#0F62FE,#2DD4BF); color: #fff; display: flex; align-items: center; justify-content: center; }
.profile-name { font-size: 12.5px; font-weight: 600; margin: 0; line-height: 1.2; }
.profile-role { font-size: 10.5px; color: var(--text-muted); margin: 0; }

.content { padding: 24px; flex: 1; }

.app-footer { padding: 18px 24px 26px; text-align: center; border-top: 1px solid var(--card-border); }
.app-footer p { margin: 0; font-size: 12.5px; color: var(--text-muted); font-weight: 500; }
.app-footer-sub { font-size: 11px !important; margin-top: 4px !important; opacity: .75; }

/* Hero */
.hero {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 26px; padding: 34px;
  backdrop-filter: blur(20px); box-shadow: var(--shadow-card); margin-bottom: 22px; overflow: hidden; position: relative;
}
.hero::before {
  content: ''; position: absolute; width: 380px; height: 380px; border-radius: 50%;
  background: radial-gradient(circle, rgba(45,212,191,0.16), transparent 70%); top: -160px; right: -120px;
}
.eyebrow { font-size: 11.5px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: #0F62FE; }
.theme-dark .eyebrow { color: #61a6ff; }
.hero-copy h1 { font-size: 34px; font-weight: 700; line-height: 1.15; margin: 10px 0 12px; letter-spacing: -.5px; }
.hero-copy p { font-size: 14px; color: var(--text-muted); max-width: 560px; line-height: 1.6; margin: 0 0 20px; }
.hero-actions { display: flex; gap: 10px; margin-bottom: 24px; flex-wrap: wrap; }
.hero-stats { display: flex; gap: 26px; flex-wrap: wrap; }
.hero-stats div { display: flex; flex-direction: column; }
.hero-stats b { font-size: 20px; font-family: 'JetBrains Mono', monospace; }
.hero-stats span { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

.btn {
  display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border-radius: 13px; border: none;
  font-family: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; transition: transform .18s ease, box-shadow .18s ease;
}
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg,#0F62FE,#0a4fd1); color: #fff; box-shadow: 0 8px 20px rgba(15,98,254,0.35); }
.btn-primary:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(15,98,254,0.45); }
.btn-ghost { background: rgba(45,212,191,0.12); color: #0d9488; border: 1px solid rgba(45,212,191,0.3); }
.theme-dark .btn-ghost { color: #5eead4; }
.btn-ghost:hover { transform: translateY(-2px); }

/* Cards & grids */
.grid-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 18px; }
.grid-cards.cols-2 { grid-template-columns: repeat(2, 1fr); }
.grid-cards.cols-3 { grid-template-columns: repeat(3, 1fr); }
.mt-grid { margin-top: 18px; }

.glass-card {
  background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 20px; padding: 20px;
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: var(--shadow-card);
  transition: transform .22s ease, box-shadow .22s ease; animation: fadeInUp .35s ease;
}
.glass-card:hover { transform: translateY(-3px); box-shadow: 0 14px 34px rgba(15,98,254,0.12); }
.glass-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; gap: 10px; flex-wrap: wrap; }
.glass-card-head-left { display: flex; align-items: center; gap: 10px; }
.glass-card-head h3 { font-size: 14px; font-weight: 600; margin: 0; }

.icon-chip { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.icon-chip.tone-primary, .stat-icon.tone-primary { background: rgba(15,98,254,0.14); color: #0F62FE; }
.icon-chip.tone-teal, .stat-icon.tone-teal { background: rgba(45,212,191,0.16); color: #0d9488; }
.icon-chip.tone-success, .stat-icon.tone-success { background: rgba(34,197,94,0.14); color: #16a34a; }
.icon-chip.tone-amber, .stat-icon.tone-amber { background: rgba(245,158,11,0.14); color: #d97706; }
.icon-chip.tone-danger, .stat-icon.tone-danger { background: rgba(239,68,68,0.14); color: #dc2626; }
.theme-dark .icon-chip.tone-teal { color: #5eead4; }
.theme-dark .icon-chip.tone-success { color: #4ade80; }
.theme-dark .icon-chip.tone-amber { color: #fbbf24; }

.stat-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.stat-item { display: flex; flex-direction: column; gap: 4px; }
.stat-item-top { display: flex; align-items: center; gap: 6px; color: var(--text-muted); }
.stat-label { font-size: 11.5px; font-weight: 500; }
.stat-value-row { display: flex; align-items: baseline; gap: 4px; }
.stat-value { font-size: 18px; font-weight: 700; font-family: 'JetBrains Mono', monospace; }
.stat-value.tone-success { color: #16a34a; } .stat-value.tone-amber { color: #d97706; } .stat-value.tone-teal { color: #0d9488; } .stat-value.tone-primary { color: #0F62FE; }
.theme-dark .stat-value.tone-success { color: #4ade80; } .theme-dark .stat-value.tone-amber { color: #fbbf24; } .theme-dark .stat-value.tone-teal { color: #5eead4; }
.stat-unit { font-size: 11px; color: var(--text-muted); }
.stat-sub { font-size: 10.5px; color: var(--text-muted); }

.card-footline { display: flex; align-items: center; gap: 10px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--card-border); }
.muted { color: var(--text-muted); font-size: 12px; }
.muted-inline { font-size: 12px; color: var(--text-muted); font-weight: 500; margin-left: 6px; }

.badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
.badge.tone-success { background: rgba(34,197,94,0.14); color: #16a34a; }
.badge.tone-warning { background: rgba(245,158,11,0.14); color: #d97706; }
.badge.tone-danger { background: rgba(239,68,68,0.14); color: #dc2626; }
.badge.tone-default { background: rgba(100,116,139,0.14); color: #64748b; }
.theme-dark .badge.tone-success { color: #4ade80; } .theme-dark .badge.tone-warning { color: #fbbf24; } .theme-dark .badge.tone-danger { color: #f87171; }
.badge-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation: pulseDot 1.6s ease-in-out infinite; }
@keyframes pulseDot { 0%,100% { opacity: 1; } 50% { opacity: .3; } }

.big-metric { font-size: 30px; font-weight: 700; font-family: 'JetBrains Mono', monospace; margin: 4px 0; }

.battery-bar-wrap { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
.battery-bar { flex: 1; height: 12px; border-radius: 10px; background: rgba(100,116,139,0.15); overflow: hidden; }
.battery-bar-fill { height: 100%; border-radius: 10px; background: linear-gradient(90deg,#22C55E,#4ade80); transition: width .6s ease; }
.battery-pct { font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: 13px; }

.section-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
.section-header h2 { font-size: 24px; font-weight: 700; margin: 6px 0 4px; }
.section-header p { font-size: 13px; color: var(--text-muted); margin: 0; max-width: 520px; }

.segmented { display: inline-flex; background: rgba(100,116,139,0.1); border-radius: 12px; padding: 3px; gap: 2px; }
.segmented button { border: none; background: none; padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 600; color: var(--text-muted); cursor: pointer; font-family: inherit; }
.segmented button.active { background: #0F62FE; color: #fff; }

.chart-tooltip { background: var(--card-bg); backdrop-filter: blur(14px); border: 1px solid var(--card-border); border-radius: 10px; padding: 8px 12px; box-shadow: var(--shadow-card); }
.ct-label { font-size: 11px; color: var(--text-muted); margin: 0 0 4px; font-weight: 600; }
.ct-row { font-size: 12px; margin: 2px 0; display: flex; align-items: center; gap: 6px; }
.ct-dot { width: 7px; height: 7px; border-radius: 50%; }

/* Motor control */
.pid-grid { display: flex; gap: 18px; }
.pid-grid div { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pid-grid span { font-size: 11px; color: var(--text-muted); }
.pid-grid b { font-size: 18px; font-family: 'JetBrains Mono', monospace; }
.mode-toggle { display: flex; gap: 10px; margin-bottom: 18px; }
.mode-toggle button { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border-radius: 13px;
  border: 1px solid var(--card-border); background: transparent; color: var(--text-muted); font-family: inherit; font-weight: 600; font-size: 13px; cursor: pointer; }
.mode-toggle button.active { background: linear-gradient(135deg,#0F62FE,#0a4fd1); color: #fff; border-color: transparent; }
.control-buttons { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.ctrl-btn { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px 8px; border-radius: 14px; border: 1px solid var(--card-border);
  background: rgba(15,98,254,0.06); color: #0F62FE; font-family: inherit; font-weight: 600; font-size: 12px; cursor: pointer; transition: all .18s ease; }
.ctrl-btn:hover:not(:disabled) { transform: translateY(-2px); background: rgba(15,98,254,0.14); }
.ctrl-btn:disabled { opacity: .4; cursor: not-allowed; }
.ctrl-warning { background: rgba(245,158,11,0.1); color: #d97706; }
.ctrl-danger { background: rgba(239,68,68,0.12); color: #dc2626; }
.theme-dark .ctrl-btn { color: #6ea8ff; } .theme-dark .ctrl-warning { color: #fbbf24; } .theme-dark .ctrl-danger { color: #f87171; }

/* Weather */
.forecast-row { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.forecast-item { flex: 1; min-width: 90px; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 14px; background: rgba(15,98,254,0.05); }
.forecast-day { font-size: 12px; font-weight: 600; margin: 0; }
.forecast-icon { color: #F59E0B; }
.forecast-temp { font-size: 13px; margin: 0; font-family: 'JetBrains Mono', monospace; }
.forecast-rain { font-size: 10.5px; color: var(--text-muted); display: flex; align-items: center; gap: 3px; margin: 0; }

/* Alerts */
.alert-list { display: flex; flex-direction: column; gap: 12px; }
.alert-row { display: flex; gap: 14px; align-items: flex-start; padding: 16px; border-radius: 16px; background: var(--card-bg); border: 1px solid var(--card-border); backdrop-filter: blur(16px); animation: fadeInUp .3s ease; }
.alert-icon { width: 34px; height: 34px; border-radius: 11px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.alert-icon.tone-warning { background: rgba(245,158,11,0.14); color: #d97706; }
.alert-icon.tone-danger { background: rgba(239,68,68,0.14); color: #dc2626; }
.alert-icon.tone-success { background: rgba(34,197,94,0.14); color: #16a34a; }
.alert-body { flex: 1; }
.alert-top { display: flex; align-items: center; gap: 10px; justify-content: space-between; }
.alert-title { font-size: 13.5px; font-weight: 600; margin: 0; }
.alert-detail { font-size: 12px; color: var(--text-muted); margin: 4px 0; line-height: 1.5; }
.alert-time { font-size: 10.5px; color: var(--text-muted); margin: 0; }
.alert-dismiss { background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; }
.alert-dismiss:hover { color: #dc2626; }

/* Settings */
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.field span { font-size: 12px; font-weight: 500; color: var(--text-muted); }
.field-input { display: flex; align-items: center; background: var(--input-bg); border: 1px solid var(--card-border); border-radius: 11px; padding: 0 12px; }
.field-input input { flex: 1; border: none; background: none; padding: 10px 0; font-family: inherit; font-size: 13px; color: var(--text); outline: none; }
.field-unit { font-size: 11.5px; color: var(--text-muted); }

/* Skeleton */
.skeleton { background: linear-gradient(90deg, var(--skeleton) 0%, rgba(255,255,255,0.25) 50%, var(--skeleton) 100%); background-size: 200% 100%; animation: shimmer 1.4s ease-in-out infinite; }
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

/* Toast */
.toast { position: fixed; bottom: 26px; right: 26px; z-index: 100; display: flex; align-items: center; gap: 8px; padding: 13px 18px; border-radius: 14px;
  background: var(--card-bg); backdrop-filter: blur(20px); border: 1px solid var(--card-border); box-shadow: var(--shadow-card); font-size: 13px; font-weight: 500; animation: fadeInUp .28s ease; }
.toast.tone-success { color: #16a34a; } .toast.tone-warning { color: #d97706; } .toast.tone-danger { color: #dc2626; }

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes fadeInUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

.only-mobile { display: none; }

/* Responsive */
@media (max-width: 1100px) {
  .grid-cards.cols-3 { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 860px) {
  .sidebar { position: fixed; left: 0; transform: translateX(-100%); box-shadow: 0 0 40px rgba(0,0,0,0.25); }
  .sidebar.open { transform: translateX(0); }
  .sidebar-scrim { display: block; }
  .sidebar-close { display: block; }
  .only-mobile { display: flex; }
  .only-desktop { display: none; }
  .grid-cards.cols-2, .grid-cards.cols-3 { grid-template-columns: 1fr; }
  .control-buttons { grid-template-columns: repeat(2, 1fr); }
  .content { padding: 16px; }
  .hero { padding: 22px; }
  .hero-copy h1 { font-size: 26px; }
  .lang-label { display: none; }
}
@media (max-width: 480px) {
  .stat-grid-2 { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
`;
