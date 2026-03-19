import useSWR from 'swr';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error('An error occurred while fetching the data.');
    (error as any).info = await res.json();
    (error as any).status = res.status;
    throw error;
  }
  return res.json();
};

export const useUser = () => {
  const { data, error, mutate } = useSWR('/api/auth/me', fetcher);
  return {
    user: data?.user,
    isLoading: !error && !data,
    isError: error,
    mutate,
  };
};

export const useTodos = (date?: string) => {
  const url = date ? `/api/todos?date=${date}` : '/api/todos';
  const { data, error, mutate } = useSWR(url, fetcher);
  return {
    todos: data,
    isLoading: !error && !data,
    isError: error,
    mutate,
  };
};
