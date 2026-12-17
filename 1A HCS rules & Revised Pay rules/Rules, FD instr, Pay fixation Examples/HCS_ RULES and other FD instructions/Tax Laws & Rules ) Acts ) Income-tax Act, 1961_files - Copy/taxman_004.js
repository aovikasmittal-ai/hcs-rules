
//this function is also used in static pages. Not to change the signatures of this page
function OpenFormByPath(path, openOnSelf) {
    if (typeof path !== "undefined" && path != '') {
        var actualPath = unescape(path);
        if (actualPath.indexOf("?") > -1) {
            actualPath = path.split("?")[0];
        }
        else if (actualPath.indexOf("&") > -1) {
            actualPath = path.split("&")[0];
        }
        //if path is relative, its not external link. Also if path contains &int=1, it is not external
        if (path.indexOf('int=1') == -1 && IsAbsolutePath(actualPath) && escape(actualPath).indexOf(escape(_spPageContextInfo.webAbsoluteUrl)) == -1) {
            OpenConfirmWindow(actualPath);
        }
        else {
            var extensionArray = actualPath.match(/\.[^.]+$/);
            var extension = extensionArray[0].toLowerCase();
            if (extension == '.htm' || extension == '.html' || extension == '.pdf') {
                if (extension == '.pdf') {
                    //window.open(actualPath);
                    DownloadPDFByPath(actualPath);
                }
                else {
                    openUrlViewer(path, openOnSelf);
                }
            }
            else if (extension == '.aspx') {
                window.open(actualPath, '_self');
            }
            else {
                window.open(actualPath);
            }
        }
    }
}

jQuery.download = function (url, data, method) {
    //url and data options required
    if (url && data) {
        //data can be string of parameters or array/object
        data = typeof data == 'string' ? data : jQuery.param(data);
        //split params into form inputs
        var inputs = '';
        jQuery.each(data.split('&'), function () {
            var pair = this.split('=');
            inputs += '<input type="hidden" name="' + pair[0] +
                '" value="' + pair[1] + '" />';
        });
        //send request
        jQuery('<form action="' + url +
                '" method="' + (method || 'post') + '">' + inputs + '</form>')
            .appendTo('body').submit().remove();
    };
};

function DownloadPDFByPath(path) {
    if (typeof path !== "undefined" && path != '') {       
        $.download(path, 'filename=mySpreadsheet&format=pdf&content=' + 'Test');
    }
}

function openViewer(actType, CMSID, SearchText) {
    var itemUrl = _spPageContextInfo.webAbsoluteUrl + "/_layouts/15/dit/mobile/viewer.aspx?grp=" + actType + "&cname=CMSID&cval=" + CMSID + "&k=" + SearchText;
    openDialogWithMessageWithParams(true, itemUrl, 1050, 1000, null); // Changed 950 to 1050 to fix scroller issue
    return false;
}

function openUrlViewer(path, openOnSelf) {
    if (typeof path !== "undefined" && path != '') {
        var relativePath = '';
        if (path.indexOf('http') > 0) {
            //path doesnot starts with http, means its relative url. In that case evaluate relative url
            if (_spPageContextInfo.webServerRelativeUrl != '/') {
                relativePath = _spPageContextInfo.webServerRelativeUrl
            }
        }
        var itemUrl = _spPageContextInfo.webAbsoluteUrl + "/_layouts/15/dit/mobile/viewer.aspx?path=" + relativePath + path;
        if (openOnSelf === "_self") {
            window.location.href = itemUrl;
        }
        else {
            window.open(itemUrl);
        }
        return false;
    }
}

function IsAbsolutePath(s) {
    return s.charAt(0) != "#"
      && s.charAt(0) != "/"
      && (s.indexOf("//") == -1
        || s.indexOf("//") > s.indexOf("#")
        || s.indexOf("//") > s.indexOf("?")
    );
}

function CloseDialogCallback(dialogResult, returnValue) {
    if (dialogResult == SP.UI.DialogResult.OK) {
        window.location.href = returnValue;
        SP.UI.Notify.addNotification(returnValue, false);
    }
    else {
        SP.UI.Notify.addNotification(" Cancelled", false);
    }
    //setTimeout("SP.UI.ModalDialog.RefreshPage(dialogResult);", 1000);
}

function CloseDialogCallbackWithMessage(dialogResult, returnValue) {
    if (dialogResult == SP.UI.DialogResult.OK) {
        if (typeof returnValue !== "undefined" && returnValue.length > 1) {
            window.location.href = returnValue[0];
            SP.UI.Notify.addNotification(returnValue[1], false);
        }
    }
    else {
        if (returnValue == null || returnValue == '' || returnValue == 'null') {
            returnValue = 'Cancel...';
        }
        ///SP.UI.Notify.addNotification(returnValue, false); removed notification on popup closed.
    }
    $('body.ms-backgroundImage').removeClass("scrollhide");
    //setTimeout("SP.UI.ModalDialog.RefreshPage(dialogResult);", 1000);
}

function OpenConfirmWindow(actualPath) {

    /* 
     This link shall take you to a webpage outside www.incometaxindia.gov.in. For any query regarding the contents of the linked page, please contact the webmaster of the concerned website.
    */
    //New Code
    //var title = "This link shall take you to a webpage outside www.incometaxindia.gov.in. For any query regarding the contents of the linked page, please contact the webmaster of the concerned website.";
    //var title = Res.msg_ITOFFICEINDIA_VIEW_STATS_TOOLTIP;
    var title = Res.msg_EXTERNAL_SITE_REDIRECTION;
    var r = confirm(title);
    if (r == true) {
        //var itemUrl = _spPageContextInfo.webAbsoluteUrl + "/_layouts/15/dit/mobile/Confirm.aspx?path=" + actualPath;
        window.open(actualPath, "_blank");
    } else {
        return false;
    }    
}

function openMinDialogWithMessageWithParams(needCallbackFunction, pageUrl, customWidth, customHeight, dlgArgs) {
    var options = { url: pageUrl, showClose: true, allowMaximize: false, width: customWidth, height: customHeight, args: dlgArgs };
    if (needCallbackFunction) {
        options.dialogReturnValueCallback = Function.createDelegate(null, CloseDialogCallbackWithMessage);
    }
    SP.SOD.execute('sp.ui.dialog.js', 'SP.UI.ModalDialog.showModalDialog', options);
    var y = $(window).scrollTop();
    var boxBorder = $(window).height() - $(".ms-dlgContent").height();
    y = boxBorder / 2;
    $(".ms-dlgContent").css({ position: 'fixed', top: y });
    return false;
}

function OpenFormByType(docGroup, docCMSID, searchText, openOnSelf) {
    if (docGroup != '' && docCMSID != '') {
        $.ajax({
            url: _spPageContextInfo.webAbsoluteUrl + "/_vti_bin/taxmann.iti.webservices/DataWebService.svc/GetFilePath/" + docCMSID + "/" + docGroup,
            //dit01:90/_vti_bin/TAXMANN.ITI.WEBSERVICE/DataWebService.svc/GetFilePath/102120000002043243/Act
            contentType: "text/html",
            async: false,
            type: "GET"
        })
    .done(Function.createDelegate(this, readFileSuccess));
    }

    function readFileSuccess(filePath) {
        OpenFormByPath(filePath, openOnSelf);
    }
}

function GetFilePathByCMSID() {
    try {
        this.DocGroup = '';
        this.DocCMSID = '';

        this.SelfWindow = '';
        this.SearchText = '';

        GetFilePathByCMSID.prototype.GetFilePath = function () {
            'use strict';
            var results;
            var queryText = 'DITCMSID=' + this.DocCMSID + ' DITGROUP=' + this.DocGroup; // + this.Title + ' ';
            var clientContext = new SP.ClientContext.get_current();

            // This code runs when the DOM is ready and creates a context object which is needed to use the SharePoint object model
            var keywordQuery = new Microsoft.SharePoint.Client.Search.Query.KeywordQuery(clientContext);
            // Set Row Limit
            //keywordQuery.set_rowLimit(10);
            keywordQuery.set_queryText(queryText);

            // Set Trim Duplicates to False
            keywordQuery.set_trimDuplicates(false);

            keywordQuery.set_ignoreSafeQueryPropertiesTemplateUrl(false);
            keywordQuery.set_safeQueryPropertiesTemplateUrl("spfile://webroot/queryparametertemplate.xml")

            var searchExecutor = new Microsoft.SharePoint.Client.Search.Query.SearchExecutor(clientContext);

            var results = searchExecutor.executeQuery(keywordQuery);

            var openOnSelf = this.SelfWindow;
            var searchText = this.SearchText;
            clientContext.executeQueryAsync(function (result) { onQuerySuccessFilePath(results, searchText, openOnSelf); }, onQueryFailFilePath)
        }

        onQuerySuccessFilePath = function (results, searchText, openOnSelf) {
            var currentFilePath = '';
            $.each(results.m_value.ResultTables[0].ResultRows, function () {
                currentFilePath = this.Path;
                if (typeof searchText !== 'undefined' && searchText != '') {
                    currentFilePath += "&k=" + searchText;
                }
                return false;
            });
            OpenFormByPath(currentFilePath, openOnSelf);            
        }

        onQueryFailFilePath = function (sender, args) {
            alert('Exception while getting file path.')
        }
    }
    catch (e) { }
}

function GetParameterByName(name) {
    name = name.replace(/[\[]/, "\\\[").replace(/[\]]/, "\\\]");
    var regexS = "[\\?&]" + name + "=([^&#]*)",
        regex = new RegExp(regexS),
        results = regex.exec(window.location.href);
    if (results == null) {
        return "";
    } else {
        return decodeURIComponent(results[1].replace(/\+/g, " "));
    }
}

$(document).ready(function () {
    UpdateAllExternalLinks();
});

//Start code on Cross Site Linking
function UpdateAllExternalLinks() {
    $("a.CrossSiteLink").click(function () {
        var linkValue = $(this).attr('href');
        var siteAbvr = $(this).attr('aria-label');
        if (linkValue !== '') {
            if (typeof siteAbvr !== 'undefined' && siteAbvr !== '') {
                OpenWindowByRelativeURL(siteAbvr, linkValue, true);
            }
            else {
                OpenFormByType(linkValue);
            }
        }
        return false;
    });

    $("a.InternalDocsLink").click(function () {
        var linkValue = $(this).attr('aria-label');
        var linkArray = linkValue.split(':');
        if (linkArray.length == 3) {
            //javascript: openViewer('Act', '102120000000010483', '')
            javascript: OpenFormByType(linkArray[0], linkArray[1]);
        }
        return false;
    });
}

function openDialogWithMessageWithParams(needCallbackFunction, pageUrl, customWidth, customHeight, dlgArgs) {
    var options = { url: pageUrl, showClose: true, showMaximized: true, args: dlgArgs };
    if (needCallbackFunction) {
        options.dialogReturnValueCallback = Function.createDelegate(null, CloseDialogCallbackWithMessage);
    }
    SP.SOD.execute('sp.ui.dialog.js', 'SP.UI.ModalDialog.showModalDialog', options);
    var y = $(window).scrollTop();
    var boxBorder = $(window).height() - $(".ms-dlgContent").height();
    y = y + boxBorder / 2;
    $(".ms-dlgContent").css({ position: 'fixed', top: y });

    $('body.ms-backgroundImage').addClass("scrollhide");

    return false;
    /*
    //Code for opening Popup in place of viewer
    var viewerURL = '';
    var options = 'menubar=no,height=' + screen.height + ',width=' + screen.width + ',resizable=0,toolbars=no,menubar=no,fullscreen=yes';
    if (pageUrl.indexOf('IsDlg') > 0) {
        viewerURL = pageUrl.replace('IsDlg=1', 'IsDlg=0');
    }
    else {
        viewerURL = pageUrl + "&IsDlg=0";
    }
    window.open(viewerURL, '_blank', options)
    return false;
    */
}

//Jquery - Highlighter
jQuery.fn.highlight = function (inputText) {
    if (typeof inputText !== 'undefined' && inputText != '') {
        function innerHighlight(node, inputText) {
            var skip = 0;
            try {
                if (node.nodeType == 3) {
                    inputText = $.trim(inputText); // Trim text
                    inputText = inputText.replace(/-/g, ' '); //replace - with space(Income-Tax will be Income Tax)
                    if (_spPageContextInfo.currentLanguage == '1033') {
                        inputText = inputText.replace(/[^a-z0-9\s]/gi, '').replace(/[_\s]/g, ' ');// Removes Special Characters
                    }
                    //inputText = inputText.replace(/[^a-z0-9\s]/gi, '').replace(/[_\s]/g, ' ');// Removes Special Characters
                    inputText = inputText.replace(/ +(?= )/g, ''); // Removes Extra Spaces
                    var inputArr = inputText.split(' ');
                    inputArr.unshift(inputText);
                    //Added code to sort
                    var theResultsMulti = new Array();
                    for (i = 0; i < inputArr.length; i++) {
                        var value = inputArr[i];
                        if (value.length > 1) {
                            var theResults = new Array(); // THIS ARRAY NEEDS TO BE CLEARED OF PREVIOUS VALUES EACH ITERATION SO THAT IT CAN BE PROPERLEY USED BELOW
                            theResults[0] = value;
                            theResults[1] = value.length;
                            theResultsMulti.push(theResults);
                        }
                    };
                    theResultsMulti.sort(function (a, b) {
                        return a[1] - b[1];
                        //Sort the array
                    });

                    /*theResultsMulti = jQuery.grep(theResultsMulti, function (a) {
                        return a[1] > 2;
                        //only highlight words which has more than 2 characters
                    });
                    */
                    theResultsMulti.reverse();
                    //Code End
                    var outPut = '';
                    $.each(theResultsMulti, function (index, value) {
                        pat = value[0]; //[0] is added to get text not count
                        var pos = node.data.toUpperCase().indexOf(pat);
                        if (pos >= 0) {
                            var spannode = document.createElement('c0');
                            // spannode.className = 'highlight';                            
                            var middlebit = node.splitText(pos);
                            var endbit = middlebit.splitText(pat.length);
                            var middleclone = middlebit.cloneNode(true);
                            spannode.appendChild(middleclone);
                            middlebit.parentNode.replaceChild(spannode, middlebit);
                            skip = 1;
                        }
                    });
                }
                else if (node.nodeType == 1 && node.childNodes && !/(script|style)/i.test(node.tagName)) {
                    for (var i = 0; i < node.childNodes.length; ++i) {
                        i += innerHighlight(node.childNodes[i], inputText);
                    }
                }
            }
            catch (e) { }
            return skip;
        }
        return this.length && inputText && inputText.length ? this.each(function () {
            innerHighlight(this, inputText.toUpperCase());
        }) : this;
    }
};

jQuery.fn.removeHighlight = function () {
    return this.find("span.highlight").each(function () {
        this.parentNode.firstChild.nodeName;
        with (this.parentNode) {
            replaceChild(this.firstChild, this);
            normalize();
        }
    }).end();
};

function GoToPage(pageLink) {
    //var contextUrl = _spPageContextInfo.siteServerRelativeUrl;
    var currentUrl = _spPageContextInfo.siteAbsoluteUrl + pageLink;
    window.open(currentUrl, '_self');
}

//$(document).ready(function () {
//    $("div.footerTag span").hide();
//    var footerMessageEnglish = "<span>© This is the official website of Central Board of Direct Taxes (CBDT), Department of Revenue, Ministry of Finance, Government of India.</span>";
//    var footerMessageHindi = "<span>© यह केंद्रीय प्रत्यक्ष कर बोर्ड (सीबीडीटी), राजस्व विभाग, वित्त मंत्रालय, भारत सरकार की आधिकारिक वेबसाइट है।</span>";
//    if (_spPageContextInfo.currentLanguage == '1033') {
//        $("div.footerTag").html(footerMessageEnglish);
//    }
//    else if (_spPageContextInfo.currentLanguage == '1081') {
//        $("div.footerTag").html(footerMessageHindi);
//    }
//    $("div.mobilemenu nav ul#divNotifi  li:nth-child(8)").hide(); //To hide 'Departmental News'
//});

//$(document).ready(function () {
//    //$("div.mobilemenu nav ul#divNotifi  li:nth-child(8)").hide();
//    $(".divNotifiFirst").hide();
//});

function ProcessImn() { }
function ProcessImnMarkers() { }