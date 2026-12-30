export type Task = {
  id: number;
  title: string;
  description: string;
  completed: boolean;
};

export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
};

const tokenKey = 'taskflow_access_token';

export const getToken = () => sessionStorage.getItem(tokenKey);
export const setToken = (token: string) => sessionStorage.setItem(tokenKey, token);
export const clearToken = () => sessionStorage.removeItem(tokenKey);

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getToken();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const errorText = await response.text();

      if (errorText) {
        try {
          const body = JSON.parse(errorText);
          message = body.message || body.error || message;
        } catch {
          message = errorText;
        }
      }
    } catch {
      // Response may be empty
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const responseText = await response.text();

  if (!responseText) {
    return undefined as T;
  }

  try {
    return JSON.parse(responseText) as T;
  } catch {
    return responseText as T;
  }
}

export const api = {
  login: (email: string, password: string) =>
    request<string>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  register: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) =>
    request<Profile>('/api/users', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  profile: () => request<Profile>('/api/users/me'),

  tasks: () => request<Task[]>('/api/tasks'),

  createTask: (data: Pick<Task, 'title' | 'description'>) =>
    request<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ ...data, completed: false })
    }),

  updateTask: (task: Task) =>
    request<Task>(`/api/tasks/${task.id}`, {
      method: 'PUT',
      body: JSON.stringify(task)
    }),

  deleteTask: (id: number) =>
    request<void>(`/api/tasks/${id}`, {
      method: 'DELETE'
    })
};