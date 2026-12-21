import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { Shell } from './Shell.jsx';
import { Editor } from './Editor.jsx';
import { Filter } from './Filter.jsx';

const data = JSON.parse(document.getElementById('data').textContent);
hydrateRoot(document.getElementById('app'), <Shell {...data.shell} />, { identifierPrefix: 's' });
if (data.editor) hydrateRoot(document.getElementById('editor'), <Editor {...data.editor} />, { identifierPrefix: 'e' });
if (data.filter) hydrateRoot(document.getElementById('filter'), <Filter {...data.filter} />, { identifierPrefix: 'f' });
