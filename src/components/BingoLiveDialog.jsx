import Modal from './Modal.jsx'

/** "Stop the bingo event?" / "Start the bingo event?" (#liveDlg). `on` says whether it is live now. */
export default function BingoLiveDialog({ open, on, onClose, onYes }) {
  return (
    <Modal id="liveDlg" open={open} onClose={onClose}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          onClose()
          onYes()
        }}
      >
        <h3 id="liveDlgT">{on ? 'Stop the bingo event?' : 'Start the bingo event?'}</h3>
        <p id="liveDlgP">
          {on
            ? 'Stamping will lock, the board keeps its final results, and the event leaves the Home page. You can start it again any time.'
            : 'Teams will be able to stamp tiles again, and the event returns to the Home page as live.'}
        </p>
        <div className="row">
          <button className="btn" type="button" value="no" onClick={onClose}>
            Cancel
          </button>
          <button className="btn gold" value="yes" id="liveDlgOk">
            {on ? 'Stop event' : 'Start event'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
