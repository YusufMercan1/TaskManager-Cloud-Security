export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type Task = {
  id: number; title: string; description: string; completed: boolean;
  priority: Priority; category: string; dueDate: string | null;
};
export type TaskInput = Omit<Task, 'id'>;
export type Profile = { firstName: string; lastName: string; email: string };
const tokenKey = 'taskflow_access_token';
export const getToken = () => sessionStorage.getItem(tokenKey);
export const setToken = (token: string) => sessionStorage.setItem(tokenKey, token);
export const clearToken = () => sessionStorage.removeItem(tokenKey);
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  const token = getToken(); if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(path, { ...options, headers });
  const text = response.status === 204 ? '' : await response.text();
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (text) { try { const body = JSON.parse(text); message = body.message || body.error || message; } catch { message = text; } }
    if (response.status === 401) clearToken();
    throw new Error(message);
  }
  if (!text) return undefined as T;
  try { return JSON.parse(text) as T; } catch { return text as T; }
}
export const api = {
  login: (email: string, password: string) => request<string>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (data: { firstName: string; lastName: string; email: string; password: string }) => request<Profile>('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  profile: () => request<Profile>('/api/users/me'),
  tasks: () => request<Task[]>('/api/tasks'),
  createTask: (data: Omit<TaskInput, 'completed'>) => request<Task>('/api/tasks', { method: 'POST', body: JSON.stringify({ ...data, completed: false }) }),
  updateTask: (task: Task) => request<Task>(`/api/tasks/${task.id}`, { method: 'PUT', body: JSON.stringify(task) }),
  deleteTask: (id: number) => request<void>(`/api/tasks/${id}`, { method: 'DELETE' })
};
