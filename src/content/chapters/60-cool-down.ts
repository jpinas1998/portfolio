import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'cool-down',
  kind: 'education',
  name: t('Education', 'Formación'),
  role: t('Degree, certification and awards', 'Carrera, certificación y premios'),
  period: t('2018 – 2021', '2018 – 2021'),
  since: '2018',
  wod: t('One rep max: lift the whole stack', 'Una repetición máxima: levanta todo el stack'),
  summary: t('A degree, a certification and a few podiums.', 'Una ingeniería, una certificación y algunos podios.'),
  theme: 'rooftop',
  guide: 'coach',
  stations: [
    {
      id: 'degree',
      exercise: 'rings',
      name: t('Computer engineering', 'Ingeniería informática'),
      prop: 'diploma',
      summary: t('B.Sc. from the Technological University of Havana (CUJAE).', 'Grado por la Universidad Tecnológica de La Habana (CUJAE).'),
      period: t('2018 – 2021', '2018 – 2021'),
      details: [
        t('B.Sc. in Computer Engineering, Technological University of Havana (CUJAE), Cuba.', 'Grado en Ingeniería Informática, Universidad Tecnológica de La Habana (CUJAE), Cuba.'),
      ],
    },
    {
      id: 'clickhouse',
      exercise: 'snatch',
      name: t('ClickHouse certification', 'Certificación de ClickHouse'),
      prop: 'certificate',
      summary: t('Official certification: data modeling, querying and analysis.', 'Certificación oficial: modelado, consulta y análisis de datos.'),
      stack: ['clickhouse'],
      details: [
        t('Official ClickHouse certification in data modeling, querying and analysis. Credential on Credly.', 'Certificación oficial de ClickHouse en modelado, consulta y análisis de datos. Credencial en Credly.'),
      ],
    },
    {
      id: 'awards',
      exercise: 'one-rep-max',
      name: t('Podium', 'Podio'),
      prop: 'podium',
      summary: t('Innovation, computing contests and game development.', 'Innovación, concursos de computación y desarrollo de videojuegos.'),
      wins: [t('CITMA First Prize', 'Primer Premio CITMA'), 'Global Game Jam'],
      details: [
        t('CITMA First Prize and Provincial Innovation Award, 2021: Gemalab, PCR sample-flow management.', 'Primer Premio CITMA y Premio Provincial de Innovación, 2021: Gemalab, gestión del flujo de muestras PCR.'),
        t('First Prize, National Computing Contest, 2020: queue management system.', 'Primer premio, Concurso Nacional de Computación, 2020: sistema de gestión de colas.'),
        t('Sustainable Development Award, Global Game Jam, 2020: the video game 30 Seconds City.', 'Premio al Desarrollo Sostenible, Global Game Jam, 2020: el videojuego 30 Seconds City.'),
        t('Second Prize, National Computing Contest, 2019: instance generator for team formation.', 'Segundo premio, Concurso Nacional de Computación, 2019: generador de instancias para formar equipos.'),
      ],
    },
  ],
});
