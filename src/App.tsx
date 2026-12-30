import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clearGuidePending, isGuidePending } from './auth/pending'
import { Celebration } from './components/Celebration'
import { Guide } from './components/Guide'
import { InstallDialog } from './components/InstallDialog'
import { Menu } from './components/Menu'
import type { NodeRepository } from './data/repository'
import { useCelebration } from './hooks/useCelebration'
import { useRoute } from './hooks/useRoute'
import { ProjectScreen } from './screens/ProjectScreen'
import { ProjectsScreen } from './screens/ProjectsScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { useSession } from './session'
import { useNodes } from './store'

export const App = ({ repo }: { repo: NodeRepository }) => {
  const { t } = useTranslation()
  const session = useSession()
  const uid = session?.user.uid
  const nodeStore = useNodes(repo, {
    createdBy: uid,
    createdByName: session?.members.find((m) => m.uid === uid)?.displayName || session?.user.displayName || undefined,
  })
  const celebration = useCelebration(nodeStore)
  const store = { ...nodeStore, toggle: celebration.toggle }
  const [route, navigate] = useRoute()
  const [menuOpen, setMenuOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(isGuidePending)
  const closeGuide = useCallback(() => {
    clearGuidePending()
    setGuideOpen(false)
  }, [])
  const [installOpen, setInstallOpen] = useState(false)
  const closeInstall = useCallback(() => setInstallOpen(false), [])
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // An invite link has no meaning once you are in a space: go to the projects list.
  useEffect(() => {
    if (route.name === 'join') navigate({ name: 'projects' })
  }, [route, navigate])

  const project =
    route.name === 'project' ? store.nodes.find((n) => n.id === route.id && n.parentId === null) : undefined

  let screen
  if (route.name === 'settings') {
    screen = <SettingsScreen onBack={() => navigate({ name: 'projects' })} />
  } else if (!store.ready) {
    screen = (
      <main className="centered">
        <p className="muted">{t('common.loading')}</p>
      </main>
    )
  } else if (project) {
    screen = <ProjectScreen project={project} store={store} onBack={() => navigate({ name: 'projects' })} />
  } else {
    screen = (
      <ProjectsScreen
        store={store}
        onOpen={(id) => navigate({ name: 'project', id })}
        onOpenMenu={() => setMenuOpen(true)}
      />
    )
  }

  return (
    <div className="app">
      {store.error && (
        <div className="banner" role="alert">
          <span>{t('errors.saveFailed')}</span>
          <button type="button" className="btn" onClick={store.dismissError}>
            {t('common.close')}
          </button>
        </div>
      )}
      {screen}
      <Celebration run={celebration.run} />
      {menuOpen && (
        <Menu
          current={route}
          onNavigate={navigate}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenInstall={() => setInstallOpen(true)}
          onClose={closeMenu}
        />
      )}
      {installOpen && <InstallDialog onClose={closeInstall} />}
      {guideOpen && <Guide onClose={closeGuide} />}
    </div>
  )
}
