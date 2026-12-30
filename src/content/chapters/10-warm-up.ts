import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'warm-up',
  kind: 'skills',
  name: t('Warm-up', 'Calentamiento'),
  role: t('The toolbox', 'La caja de herramientas'),
  period: t('5+ years', 'Más de 5 años'),
  wod: t('AMRAP: APIs, data, shipping', 'AMRAP: APIs, datos, producción'),
  summary: t(
    'What I train with every day: APIs, data and production delivery.',
    'Con lo que entreno cada día: APIs, datos y despliegues a producción.',
  ),
  theme: 'gym',
  guide: 'coach',
  stations: [
    {
      id: 'python',
      exercise: 'double-unders',
      name: t('Python engine', 'Motor Python'),
      prop: 'workstation',
      summary: t('My primary backend stack.', 'Mi base principal de backend.'),
      stack: ['python', 'drf', 'flask'],
      details: [
        t('Designs REST APIs, microservices and RBAC-backed systems.', 'Diseño de APIs REST, microservicios y sistemas con control de acceso por roles.'),
        t('Builds production software from requirements to deployment.', 'Software en producción, desde los requisitos hasta el despliegue.'),
        t('Works across backend, data, integrations and frontend delivery.', 'Trabajo en backend, datos, integraciones y entrega de frontend.'),
        t('Leads delivery with architecture ownership and team coordination.', 'Dirección de entregas: arquitectura propia y coordinación del equipo.'),
      ],
    },
    {
      id: 'data',
      exercise: 'squat',
      name: t('Data rack', 'Rack de datos'),
      prop: 'server-rack',
      summary: t('Databases and ETL work.', 'Bases de datos y procesos ETL.'),
      stack: ['postgresql', 'clickhouse', 'mysql', 'mongodb', 'etl'],
      details: [
        t('Models and optimizes data-heavy products.', 'Modelado y optimización de productos con muchos datos.'),
        t('Creates and optimizes MongoDB queries and aggregation pipelines using indexes efficiently.', 'Consultas y agregaciones de MongoDB optimizadas con un buen uso de los índices.'),
        t('Certified in ClickHouse data modeling, querying and analysis.', 'Certificación en modelado, consulta y análisis de datos con ClickHouse.'),
      ],
    },
    {
      id: 'cloud',
      exercise: 'sled',
      name: t('Cloud sled', 'Trineo cloud'),
      prop: 'cloud-sled',
      summary: t('AWS, Google Cloud and the DevOps loadout.', 'AWS, Google Cloud y el equipamiento DevOps.'),
      stack: ['lambda', 'fargate', 'sagemaker', 'sqs', 'gcp', 'docker'],
      details: [
        t('Deploys with Docker, Docker Compose, Nginx and CI/CD.', 'Despliegues con Docker, Docker Compose, Nginx y CI/CD.'),
        t('Works with AWS Lambda, EC2, S3, SQS, SNS, SageMaker and Fargate.', 'Trabajo con AWS Lambda, EC2, S3, SQS, SNS, SageMaker y Fargate.'),
        t('Builds GCP Cloud Functions to process emails and automate serverless workflows.', 'Cloud Functions de GCP para procesar correos y automatizar flujos sin servidor.'),
        t('Integrates services for real-time workflows and automation.', 'Integración de servicios para flujos en tiempo real y automatización.'),
      ],
    },
  ],
});
