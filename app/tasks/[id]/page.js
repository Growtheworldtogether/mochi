import { notFound } from 'next/navigation';
import TaskForm from '@/components/TaskForm';
import { requireUser } from '@/lib/session';
import { allTasks } from '@/lib/tasks';

export const dynamic = 'force-dynamic';

export default async function EditTask({ params, searchParams }) {
  await requireUser();
  const { id } = await params;
  const task = (await allTasks()).find((t) => t.id === Number(id));
  if (!task) notFound();
  return <TaskForm task={task} error={(await searchParams).error} />;
}
