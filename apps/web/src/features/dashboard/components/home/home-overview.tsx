// StyleX only compiles the `sx` props of files that import it.
// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import { Clock, Mail, NoteEdit, Upload, Users } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Link } from "@tanstack/react-router"
import type { MyOverview } from "@/features/dashboard/api/my-overview"
import { homeStyles } from "@/features/dashboard/components/home/home-styles"
import { OverviewCard } from "@/features/dashboard/components/home/overview-card"
import { OverviewStats, StatValue } from "@/features/dashboard/components/home/overview-stats"
import { m } from "@/paraglide/messages"

// The cards are drawn while the counts load, each count held at its final size: a generic block
// in their place was a different height from the real cards, and the page jumped when they came.
export function HomeOverview({ data }: { data: MyOverview | undefined }) {
  return (
    <section sx={homeStyles.section}>
      <h2 sx={homeStyles.sectionTitle}>{m.home_overview_yours()}</h2>
      <div aria-busy={data === undefined} sx={homeStyles.grid}>
        <OverviewCard
          actions={
            <>
              <Button render={<Link to="/dashboard/upload" />} size="sm">
                <Upload />
                {m.dashboard_nav_upload()}
              </Button>
              <Button render={<Link to="/dashboard/submissions" />} size="sm" variant="ghost">
                {m.dashboard_nav_submissions()}
              </Button>
            </>
          }
          icon={<Clock />}
          title={m.home_overview_chapters()}
        >
          <OverviewStats acceptedLabel={m.home_overview_approved()} counts={data?.chapters} />
        </OverviewCard>
        <OverviewCard
          actions={
            <Button render={<Link to="/dashboard/my-suggestions" />} size="sm" variant="ghost">
              {m.dashboard_nav_my_suggestions()}
            </Button>
          }
          icon={<NoteEdit />}
          title={m.home_overview_suggestions()}
        >
          <OverviewStats acceptedLabel={m.home_overview_accepted()} counts={data?.suggestions} />
        </OverviewCard>
        <OverviewCard
          actions={
            <>
              <Button render={<Link to="/dashboard/groups" />} size="sm" variant="ghost">
                {m.dashboard_nav_my_groups()}
              </Button>
              <Button render={<Link to="/dashboard/invitations" />} size="sm" variant="ghost">
                <Mail />
                {m.dashboard_nav_invitations()}
              </Button>
            </>
          }
          icon={<Users />}
          title={m.dashboard_nav_groups()}
        >
          <dl sx={homeStyles.stats}>
            <div sx={homeStyles.stat}>
              <dt sx={homeStyles.statLabel}>{m.home_overview_groups()}</dt>
              <StatValue value={data?.groups} />
            </div>
            <div sx={homeStyles.stat}>
              <dt sx={homeStyles.statLabel}>{m.home_overview_invitations()}</dt>
              <StatValue value={data?.invitations} />
            </div>
          </dl>
        </OverviewCard>
      </div>
    </section>
  )
}
