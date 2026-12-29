import { Component } from 'react'

// Si algo falla al dibujar, React saca toda la app de la pantalla: en su lugar queda cómo volver.
export class Falla extends Component {
  state = { fallo: false }
  static getDerivedStateFromError() { return { fallo: true } }
  render() {
    if (!this.state.fallo) return this.props.children
    return (
      <main className="aviso" role="alert" style={{ '--tinta': '#fff', background: '#0b5673' }}>
        <p>Algo falló. Lo que guardaste sigue aquí.</p>
        <button className="boton" onClick={() => location.reload()}>Volver a intentar</button>
      </main>
    )
  }
}
