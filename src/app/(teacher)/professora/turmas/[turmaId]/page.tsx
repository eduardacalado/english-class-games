import { TeacherEntry } from '../../../_components/TeacherEntry';

export default async function Page({ params }: { params: Promise<{ turmaId: string }> }) {
  const { turmaId } = await params;
  return <TeacherEntry classId={turmaId} />;
}
