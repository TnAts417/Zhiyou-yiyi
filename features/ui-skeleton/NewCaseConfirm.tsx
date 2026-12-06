import CourtOverlay from './CourtOverlay';
import {ArchiveAction} from './archive-ui/ArchiveAction';
import ui from './intake-book.module.css';
export default function NewCaseConfirm({onClose,onConfirm}:{onClose:()=>void;onConfirm:()=>void}){
 return <CourtOverlay kind="closing" className={ui.confirm} title="开启新案" onClose={onClose} footer={<><ArchiveAction className={ui.action} label="保留本案" hint="" icon="back" tone="charcoal" onClick={onClose}/><ArchiveAction className={ui.action} label="确认开启新案" hint="" icon="folder" tone="red" onClick={onConfirm}/></>}><p className={ui.warning}>完成新议题受理并确认后，将替换当前浏览器中的本案存档。返回或取消将保留本案。</p></CourtOverlay>;
}
