using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Spixi;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SPIXI;

/* Save, Save all and Share of the photo in full screen: ixian:savePhoto:<id> · ixian:savePhotos:<id>,<id>… · ixian:sharePhotos:<id>[,<id>…].
 * The page sends message ids only (S11MediaRules.parsePhotoIds, 1 to 10). C# finds each message in the SHOWN channel and takes the file by its own
 * rule, the one of the viewer (photoFile); no value of the page names a file or a folder. What a platform can do is in SFileOperations.PhotoCaps:
 *   Android 10 and later: Save writes into the gallery, album "Spixi", with no window · Android 9 and older: "Save as", one photo
 *   Windows: "Save as" for one photo, one question for a folder for all · Mac: the choice of MacSaveRules for one, one save panel for all
 *   iPhone: Share only (its window has "Save Image").
 * Answers: savePhotoFailed() for one photo that was not saved · photosDone("save" | "share", <done>, <failed>), one for the whole request, when
 * no window of the system said it. Nothing after a cancel. A log line has a fixed word or the type of an exception, never an id, a name or a path. */
public partial class SingleChatPage
{
    private bool onPhotosVerb(string url)
    {
        bool saves = url.StartsWith("ixian:savePhotos:", StringComparison.Ordinal);
        if (!saves && !url.StartsWith("ixian:sharePhotos:", StringComparison.Ordinal)) return false;
        string tail = url.Substring((saves ? "ixian:savePhotos:" : "ixian:sharePhotos:").Length);
        if (S11MediaRules.parsePhotoIds(tail, out string[] ids)) _ = photosTo(saves, ids);
        else
        {
            Logging.warn("photos: the ids were refused");
            Utils.sendUiCommand(this, "photosDone", saves ? "save" : "share", "0", "1");
        }
        return true;
    }

    /** The photo file of a message of the SHOWN channel, on this device; else null and the reason (a code of S11MediaRules.savePhotoLine). */
    private string? photoFile(string hexId, out string name, out string reason)
    {
        name = "";
        reason = "nomsg";
        try
        {
            FriendMessage? fm = friend?.getMessage(selectedChannel, Crypto.stringToHash(hexId));
            if (fm == null) return null;
            reason = "notfile";
            if (fm.type != FriendMessageType.fileHeader || !(fm.completed || fm.localSender)
                || !SharedItems.parseFileHeader(fm.message, out name, out _) || !SharedItems.isImageName(name)) return null;
            reason = "nopath";
            return SharedItems.localPathOf(fm);
        }
        catch (Exception e)
        {
            Logging.warn("savePhoto lookup failed: " + e.GetType().Name);
            reason = "lookup";
            return null;
        }
    }

    private void onSavePhoto(string tail)
    {
        string reason = "parse", name = "";
        string? path = S11MediaRules.parseSavePhoto(tail, out string hexId) ? photoFile(hexId, out name, out reason) : null;
        noteSavePhoto(path == null ? reason : "start");
        if (path != null) _ = savePhotoTo(path, name);
    }

    private async Task savePhotoTo(string path, string name)
    {
        string outcome;
        try
        {
            outcome = await SFileOperations.savePhoto(path, name);
        }
        catch (OperationCanceledException)
        {
            outcome = S11MediaRules.SaveCancel;
        }
        catch (Exception e)
        {
            Logging.warn("savePhoto failed: " + e.GetType().Name);
            outcome = S11MediaRules.SaveFail;
        }
        noteSavePhoto(outcome);
    }

    /* Each step of a Save is one `[P1] savephoto r=<code>` in a dev build. An end without a file is told to the page in every build, and so is a
     * photo that went into the gallery with no window. */
    private void noteSavePhoto(string code)
    {
        if (S11MediaRules.saveFailed(code)) Utils.sendUiCommand(this, "savePhotoFailed");
        else if (code == S11MediaRules.SaveGallery) Utils.sendUiCommand(this, "photosDone", "save", "1", "0");
        if (!P1Perf.enabled)
        {
            return;
        }
        string? line = S11MediaRules.savePhotoLine(code);
        if (line != null)
        {
            P1Perf.line(line);
        }
    }

    /** Save all, or Share of one or more. A photo with no file any more counts as failed; the others go on. */
    private async Task photosTo(bool saves, string[] ids)
    {
        List<(string path, string name)> files = new List<(string path, string name)>();
        foreach (string id in ids)
        {
            if (photoFile(id, out string name, out _) is string path) files.Add((path, name));
        }
        int gone = ids.Length - files.Count, done = 0, failed = files.Count;
        try
        {
            if (files.Count > 0) (done, failed) = saves ? await SFileOperations.savePhotos(files) : await SFileOperations.sharePhotos(files);
        }
        catch (Exception e)
        {
            Logging.warn("photos failed: " + e.GetType().Name);
        }
        bool cancelled = files.Count > 0 && done + failed == 0;
        if (!cancelled && (saves || gone + failed > 0)) Utils.sendUiCommand(this, "photosDone", saves ? "save" : "share", done.ToString(), (gone + failed).ToString());
    }
}
