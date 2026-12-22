import {createRoot} from 'react-dom/client'
import {useProject} from './project'
import {Stage} from './Stage'
import {Header,Home,Strip} from './common'
import {Studio} from './Studio'
import './styles.css'
import './studio.css'
import './planner.css'
import {Plan} from './Plan'
import './scan.css'
import './modal.css'
import {Modal} from './Modal'
import {Scan} from './Scan'
import {Budget} from './Budget'
function App(){
 const p=useProject()
 return <main className={'app '+p.page}>
   <Header p={p}/>
   {(p.page==='home'||p.page==='studio')&&<>
    <section className={'viewport '+(p.page==='studio'&&p.panel?'with-side':'')}>
      <div className="canvas-area"><Stage stage={p.stage} control={p.control} loaded={p.loaded}/></div>
      {p.page==='home'?<Home p={p}/>:<Studio p={p}/>}
    </section>
    {p.page==='home'&&<Strip p={p}/>}
   </>}
   {p.page==='plan'&&<Plan p={p}/>}
   {p.page==='scan'&&<Scan p={p}/>}
   {p.page==='budget'&&<Budget p={p}/>}
   {p.modal&&<Modal p={p}/>}
   {p.toast&&!p.modal&&<div className="toast" role="status">{p.toast}</div>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
