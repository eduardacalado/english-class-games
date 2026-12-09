import { TeacherEntry } from '../../../TeacherEntry';

export default async function Page({ params }: { params: Promise<{ turmaId: string }> }) {
  const { turmaId } = await params;
  return <TeacherEntry classId={turmaId} />;
}
