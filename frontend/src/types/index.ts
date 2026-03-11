export type UserRole = '管理员' | '操作员' | '运维员';

export interface CurrentUser {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  username: string;
  role: UserRole;
}

export interface SensorReading {
  id: number;
  do_value: number;
  temperature: number;
  water_level: number;
  pressure: number;
  airflow: number;
  ph: number;
  nh3n: number;
  cod: number;
  blower_running: boolean;
  blower_frequency: number;
  created_at: string;
}

export interface DashboardRealtime {
  reading: SensorReading;
  pending_alarm_count: number;
  control_mode: 'auto' | 'manual';
  strategy: string;
}

export interface SensorHistoryResponse {
  items: SensorReading[];
}

export interface SystemConfig {
  id: number;
  sampling_seconds: number;
  updated_at: string;
}

export interface ControlConfig {
  id: number;
  mode: 'auto' | 'manual';
  strategy: '节能模式' | '高负荷模式' | '稳定优先模式';
  target_do: number;
  max_airflow: number;
  manual_airflow: number;
  updated_at: string;
}

export interface ProcessConfig {
  id: number;
  backwash_mode: '定时触发' | '压差触发';
  backwash_interval_minutes: number;
  pressure_diff_threshold: number;
  clogging_level: number;
  sludge_concentration: number;
  last_backwash_at: string | null;
  updated_at: string;
}

export interface AlarmRule {
  id: number;
  name: string;
  metric: string;
  min_value: number | null;
  max_value: number | null;
  level: '警告' | '严重';
  enabled: '是' | '否';
  created_at: string;
}

export interface AlarmRecord {
  id: number;
  rule_id: number | null;
  metric: string;
  value: number;
  level: '警告' | '严重';
  message: string;
  status: '未处理' | '已确认';
  created_at: string;
  acknowledged_at: string | null;
}

export interface ReportOverview {
  period_days: number;
  avg_do: number;
  avg_airflow: number;
  total_energy_kwh: number;
  avg_cod: number;
  avg_nh3n: number;
  estimated_efficiency: number;
}

export interface TrendPoint {
  date: string;
  avg_do: number;
  avg_cod: number;
  energy: number;
}

export interface ManagedUser {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface OperationLog {
  id: number;
  operator: string;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}
