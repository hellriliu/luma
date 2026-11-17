import { PageMeta } from '@/components/common/PageMeta';
import { ru } from '@/i18n/ru';

interface Props {
  title: string;
  /** Этап, на котором раздел будет реализован */
  stage?: number;
  /** Свой текст вместо «Раздел будет реализован…» */
  message?: string;
}

/** Заглушка раздела: маршрут уже есть в роутере, содержимое появится позже */
export function StubPage({ title, stage, message }: Props) {
  const text = message ?? (stage !== undefined ? ru.stub(stage) : '');
  return (
    <>
      <PageMeta title={title} />
      <div style={{ padding: 40, textAlign: 'center' }}>
        <h1 style={{ margin: '0 0 12px', fontSize: 24 }}>{title}</h1>
        <p style={{ margin: 0, opacity: 0.8 }}>{text}</p>
      </div>
    </>
  );
}
