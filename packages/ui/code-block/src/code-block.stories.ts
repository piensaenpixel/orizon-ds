import { type Meta, type StoryObj, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { OporCodeBlock } from './code-block';

const install = `#!/bin/sh
# Install the Orizon agent on the database host
export ORIZON_TOKEN="<your token>"
curl -fsSL https://get.orizon.example/agent.sh | sudo sh -s -- --token "$ORIZON_TOKEN" --db PROD_ACME_01`;

const grants = `-- A read-only user for Orizon
CREATE USER orizon IDENTIFIED BY "<password>";
GRANT CREATE SESSION TO orizon;
GRANT SELECT ON v_$session TO orizon;
GRANT SELECT ON v_$sql TO orizon;
SELECT COUNT(*) FROM dba_users WHERE username = 'ORIZON';`;

const long = Array.from({ length: 24 }, (_, i) => `GRANT SELECT ON dba_hist_snapshot_${String(i + 1).padStart(2, '0')} TO orizon; -- AWR history, partition ${i + 1}`).join('\n');

type Args = { title: string; code: string; language: 'shell' | 'sql' | 'plain'; filename: string; maxHeight: number | null; level: 2 | 3 | 4 | 5 | 6 | null };

const meta: Meta<Args> = {
  title: 'Opor UI/Data/CodeBlock',
  component: OporCodeBlock,
  decorators: [moduleMetadata({ imports: [OporCodeBlock] }), componentWrapperDecorator((story) => `<div style="max-width: 640px">${story}</div>`)],
  parameters: {
    docs: {
      description: {
        component:
          'A titled block of code on the dark code surface, for the SQL and shell scripts of an onboarding. **Copy** says "Copied", with its icon swapping to a check, only once the copy worked, and the library live region says it to screen readers (a red toast says to copy by hand when it fails); **Download** shows when `filename` names the file. The `title` describes both buttons, so blocks on one page are told apart; `level` (2 to 6) makes it a heading of the page outline. `language`: `shell` (default), `sql` or `plain`. `maxHeight` scrolls instead of wrapping, and the code then takes a Tab stop. `(copied)` fires with the text.',
      },
    },
  },
  argTypes: {
    language: { control: 'inline-radio', options: ['shell', 'sql', 'plain'] },
    maxHeight: { control: 'number' },
    level: { control: 'select', options: [null, 2, 3, 4, 5, 6] },
  },
  args: { title: 'install.sh', code: install, language: 'shell', filename: 'install.sh', maxHeight: null, level: null },
  render: (args) => ({
    props: args,
    template: `<opor-code-block [title]="title" [code]="code" [language]="language" [filename]="filename" [maxHeight]="maxHeight" [level]="level" />`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Sql: Story = { name: 'SQL', args: { title: 'Create the Orizon user', code: grants, language: 'sql', filename: 'orizon-user.sql' } };
export const CopyOnly: Story = { name: 'Copy only (no filename)', args: { title: 'Check the listener', code: 'lsnrctl status', filename: '' } };
export const Scrolling: Story = {
  name: 'A long script (maxHeight)',
  args: { title: 'awr-grants.sql', code: long, language: 'sql', filename: 'awr-grants.sql', maxHeight: 200 },
};
export const Onboarding: Story = {
  name: 'Two blocks in an onboarding step',
  parameters: { docs: { description: { story: 'Two blocks on one page: each Copy and Download is described by its own title ("Copy, install.sh").' } } },
  render: () => ({
    props: { install, grants },
    template: `<div style="display: grid; gap: var(--opor-space-4)">
      <opor-code-block title="1. Create the Orizon user" level="3" language="sql" [code]="grants" filename="orizon-user.sql" />
      <opor-code-block title="2. install.sh" level="3" [code]="install" filename="install.sh" />
    </div>`,
  }),
};
