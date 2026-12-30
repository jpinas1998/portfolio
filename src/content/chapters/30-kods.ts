import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'kods',
  kind: 'work',
  name: 'KODS',
  role: t('Software engineer', 'Ingeniero de software'),
  period: t('Nov 2020 – Feb 2025', 'Nov 2020 – Feb 2025'),
  since: '2020-11',
  wod: t('EMOM: validate, analyze, report, deploy', 'EMOM: validar, analizar, informar, desplegar'),
  summary: t(
    'Freight logistics: fiscal documents, email automation, machine learning, reporting and microservice delivery.',
    'Logística de transporte: documentos fiscales, automatización de correo, machine learning, informes y microservicios.',
  ),
  theme: 'depot',
  guide: 'loader',
  stations: [
    {
      id: 'tax-documents',
      exercise: 'clean',
      name: t('Tax PDF + XML validator', 'PDF fiscal + validador XML'),
      prop: 'document-press',
      summary: t('Two critical fiscal-document systems for freight logistics.', 'Dos sistemas críticos de documentos fiscales para logística.'),
      wins: [t('National tax specification', 'Especificación fiscal nacional')],
      stack: ['pdf', 'xml'],
      details: [
        t('Designed and implemented the tax-document PDF generator used by the logistics workflow.', 'Diseñó e implementó el generador de PDF fiscales que usa el flujo logístico.'),
        t('Built an equally critical XML validator aligned with the national tax specification.', 'Creó un validador XML igual de crítico, alineado con la especificación fiscal nacional.'),
        t('Converted complex fiscal rules into clear validation results before documents entered the workflow.', 'Convirtió reglas fiscales complejas en validaciones claras antes de que el documento entrara en el flujo.'),
      ],
    },
    {
      id: 'email-analyzer',
      exercise: 'sort',
      name: t('Company email analyzer', 'Analizador de correo'),
      prop: 'mail-sorter',
      summary: t('Document detection that triggers the right business action.', 'Detección de documentos que lanza la acción de negocio correcta.'),
      wins: [t('Manual monitoring, automated', 'Vigilancia manual, automatizada')],
      details: [
        t('Analyzed the company mailbox to detect when specific document types were sent or received.', 'Analizó el buzón de la empresa para detectar el envío o la recepción de ciertos documentos.'),
        t('Classified each document and triggered the correct business action for its type.', 'Clasificó cada documento y lanzó la acción de negocio que le tocaba.'),
        t('Turned a manual monitoring process into an automated operational workflow.', 'Convirtió una vigilancia manual en un flujo operativo automático.'),
      ],
    },
    {
      id: 'cost-model',
      highlight: true,
      exercise: 'deadlift',
      name: t('Cost-estimation model', 'Modelo de estimación de costes'),
      prop: 'ml-scale',
      summary: t('Cost estimation with machine learning.', 'Estimación de costes con machine learning.'),
      wins: [t('92% accuracy', '92 % de precisión')],
      stack: ['sagemaker', 'maps'],
      details: [
        t('Built a cost-estimation model with Amazon SageMaker that reached 92% accuracy.', 'Creó un modelo de estimación de costes con Amazon SageMaker que alcanzó un 92 % de precisión.'),
        t('Integrated the Google Maps APIs (Geocoding, Routes and Places) for freight route planning.', 'Integró las API de Google Maps (Geocoding, Routes y Places) para planificar rutas de transporte.'),
      ],
    },
    {
      id: 'reports',
      exercise: 'burpees',
      name: t('Report architecture', 'Arquitectura de informes'),
      prop: 'report-tower',
      summary: t('Scalable on-demand reporting for hundreds of users.', 'Informes bajo demanda y escalables para cientos de usuarios.'),
      wins: [t('Hundreds of users', 'Cientos de usuarios')],
      stack: ['fargate'],
      details: [
        t('Designed the architecture for reports executed on demand by hundreds of users.', 'Diseñó la arquitectura de los informes que cientos de usuarios lanzan bajo demanda.'),
        t('Moved expensive report generation into isolated AWS Fargate workloads.', 'Llevó la generación de informes pesados a tareas aisladas de AWS Fargate.'),
        t('Protected the main application while allowing report processing to scale independently.', 'Protegió la aplicación principal y dejó que los informes escalaran por su cuenta.'),
      ],
    },
    {
      id: 'release-platform',
      exercise: 'farmer-walk',
      name: t('Microservice release platform', 'Plataforma de entrega de microservicios'),
      prop: 'release-crane',
      summary: t('Automated delivery and real-time services across the platform.', 'Entrega automatizada y servicios en tiempo real en toda la plataforma.'),
      wins: [t('7+ microservices', 'Más de 7 microservicios')],
      stack: ['actions', 'cicd', 'firestore', 'microservices'],
      details: [
        t('Implemented GitHub Actions CI/CD pipelines for more than seven microservices.', 'Implementó el CI/CD en GitHub Actions de más de siete microservicios.'),
        t('Standardized repeatable build, test and deployment workflows across services.', 'Unificó la compilación, las pruebas y el despliegue de todos los servicios.'),
        t('Built a real-time operational chat using Google Firestore.', 'Creó un chat operativo en tiempo real con Google Firestore.'),
      ],
    },
  ],
});
