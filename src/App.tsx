import { UIProvider } from './context/UIContext';
import { Layout } from './components/Layout';
import { Sidebar } from './components/Sidebar';
import { NoteList } from './components/NoteList';
import { Editor } from './components/Editor';

function App() {
  return (
    <UIProvider>
      <Layout
        sidebarContent={<Sidebar />}
        listContent={<NoteList />}
        editorContent={<Editor />}
      />
    </UIProvider>
  );
}

export default App;
