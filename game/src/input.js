// Keyboard and mouse, the way the club notice board explains it: mouse for
// the line, A/D for the turn, hold and release SPACE (or the mouse button)
// for weight, then hold again to sweep while the stone runs.
export function attachInput(canvas, game) {
  const toSheet = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toSheet(event);
    if (game.phase === 'aim' || game.phase === 'charging') game.aimAt(p.x, p.y);
  });

  canvas.addEventListener('mousedown', (event) => {
    game.audio.wake();
    if (game.phase === 'title') { game.startMatch(); return; }
    if (game.phase === 'endCard') { game.nextEnd(); return; }
    if (game.phase === 'result') { game.startMatch(); return; }
    if (game.phase === 'aim') { const p = toSheet(event); game.aimAt(p.x, p.y); game.beginCharge(); }
    else if (game.phase === 'sliding') game.sweeping = true;
  });
  window.addEventListener('mouseup', () => {
    if (game.phase === 'charging') game.releaseCharge();
    game.sweeping = false;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat && key !== ' ') return;
    game.audio.wake();
    if (key === 'enter') {
      if (game.phase === 'title' || game.phase === 'result') game.startMatch();
      else if (game.phase === 'endCard') game.nextEnd();
    } else if (key === 'p' || key === 'escape') {
      if (game.phase !== 'title') game.paused = !game.paused;
    } else if (key === 'r') {
      game.startMatch();
    } else if (key === 'm') {
      game.audio.muted = !game.audio.muted;
      game.commentary = game.audio.muted ? 'Sound off — just the hush of the rink.' : 'Sound on.';
    } else if (key === 'a' || key === 'arrowleft') {
      game.spin = Math.max(-2, game.spin - 0.5);
    } else if (key === 'd' || key === 'arrowright') {
      game.spin = Math.min(2, game.spin + 0.5);
    } else if (key === 'w' || key === 'arrowup') {
      game.aimAt(game.aimPoint.x, game.aimPoint.y - 9);
    } else if (key === 's' || key === 'arrowdown') {
      game.aimAt(game.aimPoint.x, game.aimPoint.y + 9);
    } else if (key === 'q') {
      game.aimPower = Math.max(10, game.aimPower - 3);
    } else if (key === 'e') {
      game.aimPower = Math.min(100, game.aimPower + 3);
    } else if (key === ' ' || key === 'f') {
      if (game.phase === 'aim' && key === ' ') game.beginCharge();
      else if (game.phase === 'sliding') game.sweeping = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key.toLowerCase() === 'f') game.sweeping = false;
    if (event.key === ' ') {
      if (game.phase === 'charging') game.releaseCharge();
      game.sweeping = false;
    }
  });
}
