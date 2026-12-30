using IXICore.Streaming;

namespace SPIXI
{
    partial class StreamProcessor
    {
        /** Asks a 1:1 contact for the picture that he shows. Core's question names the address of the picture: his own. */
        public void askAvatar(Friend contact) => requestAvatar(contact, contact.walletAddress);
    }
}
