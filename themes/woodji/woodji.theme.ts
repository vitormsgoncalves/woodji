// The woodji theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in woodji.settings.json and the generated woodji.settings.ts;
// change them with `astryx experimental theme editor set woodji ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {woodjiSettings} from './woodji.settings';

export const woodjiTheme = defineTheme({
  extends: woodjiSettings,
  name: 'woodji',
});
