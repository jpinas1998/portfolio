import { t, type Copy, type Text } from '../i18n/text';

/** Families follow competition bumper plates: the colour tells the weight, the weight tells the family. */
export const FAMILIES = {
  backend: { kg: 25, name: t('Backend', 'Backend') },
  data: { kg: 20, name: t('Data', 'Datos') },
  cloud: { kg: 15, name: t('Cloud', 'Nube') },
  delivery: { kg: 10, name: t('Delivery', 'Despliegue') },
  product: { kg: 5, name: t('Product and integrations', 'Producto e integraciones') },
} as const satisfies Record<string, { kg: number; name: Text }>;

export type FamilyId = keyof typeof FAMILIES;

const catalog = {
  python: ['Python', 'PY', 'backend'],
  drf: ['Django REST Framework', 'DRF', 'backend'],
  flask: ['Flask', 'FL', 'backend'],
  microservices: [t('Microservices', 'Microservicios'), 'µS', 'backend'],
  rbac: ['RBAC', 'RB', 'backend'],
  xml: [t('XML validation', 'Validación XML'), 'XML', 'backend'],
  pdf: [t('PDF generation', 'Generación de PDF'), 'PDF', 'backend'],
  postgresql: ['PostgreSQL', 'PG', 'data'],
  clickhouse: ['ClickHouse', 'CH', 'data'],
  mysql: ['MySQL', 'MY', 'data'],
  mongodb: ['MongoDB', 'MO', 'data'],
  etl: ['ETL', 'ETL', 'data'],
  lambda: ['AWS Lambda', 'λ', 'cloud'],
  fargate: ['AWS Fargate', 'FG', 'cloud'],
  sagemaker: ['Amazon SageMaker', 'ML', 'cloud'],
  sqs: ['SQS + SNS', 'SQ', 'cloud'],
  gcp: ['GCP Cloud Functions', 'GCP', 'cloud'],
  firestore: ['Firestore', 'FS', 'cloud'],
  docker: ['Docker', 'DK', 'delivery'],
  nginx: ['Nginx', 'NX', 'delivery'],
  actions: ['GitHub Actions', 'GH', 'delivery'],
  cicd: ['CI/CD', 'CI', 'delivery'],
  vue: ['Vue.js', 'VUE', 'product'],
  maps: ['Google Maps APIs', 'MAP', 'product'],
  sendgrid: ['SendGrid', 'SG', 'product'],
  resend: ['Resend', 'RS', 'product'],
} as const satisfies Record<string, readonly [name: Copy, mark: string, family: FamilyId]>;

export type SkillId = keyof typeof catalog;

export interface Skill {
  id: SkillId;
  name: Copy;
  /** Up to three characters: what fits on a plate. */
  mark: string;
  family: FamilyId;
  kg: number;
}

export const SKILLS = Object.fromEntries(
  Object.entries(catalog).map(([id, [name, mark, family]]) => [id, { id, name, mark, family, kg: FAMILIES[family].kg }]),
) as Record<SkillId, Skill>;

export const isSkillId = (value: unknown): value is SkillId => typeof value === 'string' && value in catalog;

/** An empty competition bar weighs 20 kg. */
export const BAR_KG = 20;

export const barbellKg = (ids: Iterable<SkillId>): number => {
  let total = BAR_KG;
  for (const id of ids) total += SKILLS[id].kg;
  return total;
};
