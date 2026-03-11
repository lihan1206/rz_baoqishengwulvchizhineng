import api from './client';
import type {
  AlarmRecord,
  AlarmRule,
  ControlConfig,
  CurrentUser,
  DashboardRealtime,
  LoginResponse,
  ManagedUser,
  OperationLog,
  ProcessConfig,
  ReportOverview,
  SensorHistoryResponse,
  SystemConfig,
  TrendPoint
} from '../types';

export const loginApi = async (username: string, password: string): Promise<LoginResponse> => {
  const { data } = await api.post<LoginResponse>('/auth/login', { username, password });
  return data;
};

export const getMeApi = async (): Promise<CurrentUser> => {
  const { data } = await api.get<CurrentUser>('/auth/me');
  return data;
};

export const getRealtimeApi = async (): Promise<DashboardRealtime> => {
  const { data } = await api.get<DashboardRealtime>('/dashboard/realtime');
  return data;
};

export const getHistoryApi = async (hours: number): Promise<SensorHistoryResponse> => {
  const { data } = await api.get<SensorHistoryResponse>('/dashboard/history', { params: { hours } });
  return data;
};

export const getSamplingConfigApi = async (): Promise<SystemConfig> => {
  const { data } = await api.get<SystemConfig>('/dashboard/sampling-config');
  return data;
};

export const updateSamplingConfigApi = async (samplingSeconds: number): Promise<SystemConfig> => {
  const { data } = await api.put<SystemConfig>('/dashboard/sampling-config', {
    sampling_seconds: samplingSeconds
  });
  return data;
};

export const getControlConfigApi = async (): Promise<ControlConfig> => {
  const { data } = await api.get<ControlConfig>('/control/config');
  return data;
};

export const updateControlConfigApi = async (payload: Omit<ControlConfig, 'id' | 'updated_at'>): Promise<ControlConfig> => {
  const { data } = await api.put<ControlConfig>('/control/config', payload);
  return data;
};

export const getProcessConfigApi = async (): Promise<ProcessConfig> => {
  const { data } = await api.get<ProcessConfig>('/process/config');
  return data;
};

export const updateProcessConfigApi = async (
  payload: Pick<ProcessConfig, 'backwash_mode' | 'backwash_interval_minutes' | 'pressure_diff_threshold'>
): Promise<ProcessConfig> => {
  const { data } = await api.put<ProcessConfig>('/process/config', payload);
  return data;
};

export const triggerBackwashApi = async (): Promise<{ message: string }> => {
  const { data } = await api.post<{ message: string }>('/process/backwash/trigger');
  return data;
};

export const getAlarmRulesApi = async (): Promise<AlarmRule[]> => {
  const { data } = await api.get<AlarmRule[]>('/alarms/rules');
  return data;
};

export const createAlarmRuleApi = async (payload: Omit<AlarmRule, 'id' | 'created_at'>): Promise<AlarmRule> => {
  const { data } = await api.post<AlarmRule>('/alarms/rules', payload);
  return data;
};

export const updateAlarmRuleApi = async (
  id: number,
  payload: Omit<AlarmRule, 'id' | 'created_at'>
): Promise<AlarmRule> => {
  const { data } = await api.put<AlarmRule>(`/alarms/rules/${id}`, payload);
  return data;
};

export const deleteAlarmRuleApi = async (id: number): Promise<{ message: string }> => {
  const { data } = await api.delete<{ message: string }>(`/alarms/rules/${id}`);
  return data;
};

export const getAlarmRecordsApi = async (status?: '未处理' | '已确认'): Promise<AlarmRecord[]> => {
  const { data } = await api.get<AlarmRecord[]>('/alarms/records', { params: { status } });
  return data;
};

export const ackAlarmApi = async (id: number): Promise<{ message: string }> => {
  const { data } = await api.post<{ message: string }>(`/alarms/records/${id}/ack`);
  return data;
};

export const getReportOverviewApi = async (days: number): Promise<ReportOverview> => {
  const { data } = await api.get<ReportOverview>('/reports/overview', { params: { days } });
  return data;
};

export const getReportTrendApi = async (days: number): Promise<TrendPoint[]> => {
  const { data } = await api.get<TrendPoint[]>('/reports/trend', { params: { days } });
  return data;
};

export const getUsersApi = async (): Promise<ManagedUser[]> => {
  const { data } = await api.get<ManagedUser[]>('/users');
  return data;
};

export const createUserApi = async (payload: {
  username: string;
  full_name: string;
  role: string;
  password: string;
}): Promise<ManagedUser> => {
  const { data } = await api.post<ManagedUser>('/users', payload);
  return data;
};

export const updateUserApi = async (
  id: number,
  payload: {
    full_name: string;
    role: string;
    password?: string;
    is_active: boolean;
  }
): Promise<ManagedUser> => {
  const { data } = await api.put<ManagedUser>(`/users/${id}`, payload);
  return data;
};

export const deleteUserApi = async (id: number): Promise<{ message: string }> => {
  const { data } = await api.delete<{ message: string }>(`/users/${id}`);
  return data;
};

export const getOperationLogsApi = async (): Promise<OperationLog[]> => {
  const { data } = await api.get<OperationLog[]>('/users/operation-logs');
  return data;
};
