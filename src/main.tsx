import { render } from 'preact';
import './styles.css';
import { handleRedirect } from './jukebox/spotify';
import { App } from './ui/app';

// Spotify OAuth dönüşü varsa önce işlenir.
void handleRedirect().finally(() => render(<App />, document.getElementById('app')!));
