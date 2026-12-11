import TaskForm from '@/components/TaskForm';
import { requireUser } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'New task' };

export default async function NewTask({ searchParams }) {
  await requireUser();
  const task = { id: null, title: '', detail: '', category: 'care', every_days: 1, repeat_until_done: true, alarm: false, active: true, from_weeks: null, to_weeks: null, slots: [{ at: '09:00', label: '' }] };
  return <TaskForm task={task} error={(await searchParams).error} />;
}
